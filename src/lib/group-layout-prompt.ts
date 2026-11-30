import "server-only";

import {
  GROUP_BACK_ROW_MAX_Y,
  type GroupLayout,
  type GroupPerson,
  type GroupScene,
} from "@/lib/group-layout";

// A standing person this close (horizontally) to a seated person is described
// as standing directly behind them.
const COLUMN_TOLERANCE = 0.08;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five"];

// Horizontal position names, from the viewer's perspective.
type Side =
  | "far left"
  | "left"
  | "center-left"
  | "center"
  | "center-right"
  | "right"
  | "far right";

const MIRROR: Record<Side, Side> = {
  "far left": "far right",
  left: "right",
  "center-left": "center-right",
  center: "center",
  "center-right": "center-left",
  right: "left",
  "far right": "far left",
};

// Names for N people in one row, left to right — always symmetric.
const ROW_SIDES: Record<number, Side[]> = {
  2: ["left", "right"],
  3: ["left", "center", "right"],
  4: ["far left", "center-left", "center-right", "far right"],
  5: ["far left", "left", "center", "right", "far right"],
};

function zoneSide(x: number): Side {
  if (x < 0.2) return "far left";
  if (x < 0.4) return "left";
  if (x <= 0.6) return "center";
  if (x <= 0.8) return "right";
  return "far right";
}

/** Side names for a row sorted left to right (a lone person uses their zone). */
function rowSides(row: { x: number }[]): Side[] {
  return row.length === 1 ? [zoneSide(row[0].x)] : ROW_SIDES[row.length];
}

const seatName = (side: Side) =>
  side === "center" ? "Middle seat" : `${capitalize(side)} seat`;
const backName = (side: Side) => `Back ${side}`;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "A", "A and B", "A, B, and C". */
function listJoin(items: string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

// No scene info (migration 0030 not applied yet) → the original sofa + window text.
const LEGACY_SCENE: GroupScene = { seat: "sofa", light: "window" };

// "Light everyone …": the legacy window keeps its original wording; any other
// source is "with the same <light>"; none named = just "the same way".
function lightPhrase(light: string | null): string {
  if (light === "window") return "from the same window";
  return light ? `with the same ${light}` : "the same way";
}

interface Attached extends GroupPerson {
  /** 1-based position in the provider attachment list. */
  imageNumber: number;
  standing: boolean;
}

/**
 * Build the provider input for a group-layout order from ONE source of truth:
 * the attachment list is fixed first (person order), personId → imageNumber is
 * derived from that final list, and every prompt reference uses that number.
 * "Image N" therefore always means the N-th image actually sent.
 *
 * `uploadUrls[i]` is the signed URL of uploadPaths[i] (form field file_i).
 * `scenePrompt` is the preset's internal_prompt, used as the scene/style
 * (camera, lighting, environment) section. `groupScene` (group_seat/group_light) names
 * the seat and the light the layout text refers to, so it matches the scene.
 */
export function buildGroupGeneration({
  layout,
  uploadUrls,
  scenePrompt,
  groupScene,
}: {
  layout: GroupLayout;
  uploadUrls: string[];
  scenePrompt: string;
  groupScene?: GroupScene | null;
}): { imageUrls: string[]; prompt: string } {
  // 1. Final attachment order — one image per person, in layout order.
  const imageUrls = layout.people.map((p) => {
    const url = uploadUrls[p.upload];
    if (!url) throw new Error(`Хүний зураг олдсонгүй (${p.id}).`);
    return url;
  });

  // 2. personId → imageNumber, derived from that final list.
  const attached: Attached[] = layout.people.map((p, i) => ({
    ...p,
    imageNumber: i + 1,
    standing: p.y < GROUP_BACK_ROW_MAX_Y,
  }));

  return {
    imageUrls,
    prompt: composePrompt(attached, scenePrompt, groupScene ?? LEGACY_SCENE),
  };
}

// Who sits and who stands is defined ONLY here (from the layout); the preset's
// scene text supplies environment, light and camera, never poses.
function composePrompt(
  people: Attached[],
  scenePrompt: string,
  setting: GroupScene,
): string {
  const n = people.length;
  const nWord = NUMBER_WORDS[n] ?? String(n);
  const solo = n === 1;
  const pair = n === 2;
  // Seat noun ("sofa", "painted wooden bench"); null = don't name the furniture.
  const seat = setting.seat;
  const img = (p: Attached) => `Image ${p.imageNumber}`;
  const byX = (a: Attached, b: Attached) => a.x - b.x;
  const front = people.filter((p) => !p.standing).sort(byX);
  const back = people.filter((p) => p.standing).sort(byX);
  const paragraphs: string[] = [];

  paragraphs.push(
    solo
      ? "Create one photorealistic portrait using the reference person exactly once. Left and right are from the viewer's perspective."
      : `Create one photorealistic family portrait using ${pair ? "both" : `all ${nWord}`} reference people exactly once. Left and right are from the viewer's perspective.`,
  );

  // Front row, left to right.
  const frontSides = front.length ? rowSides(front) : [];
  if (front.length) {
    paragraphs.push(
      [
        front.length === 1
          ? `Front row — seated${seat ? ` on the ${seat}` : ""}:`
          : `Front row — seated side by side${seat ? ` on the same ${seat}` : ""}, from left to right:`,
        ...front.map((p, i) => `- ${seatName(frontSides[i])}: ${img(p)}.`),
      ].join("\n"),
    );
  }

  // Back row: named after the seat each person stands behind (nearest seated
  // person), so "back center" means behind the middle seat — exactly as placed,
  // never re-spread to look symmetric. With nobody seated, name by row order.
  const nearestSeated = (p: Attached) =>
    front.reduce<{ i: number; d: number } | null>((best, f, i) => {
      const d = Math.abs(f.x - p.x);
      return !best || d < best.d ? { i, d } : best;
    }, null);
  const backSides: Side[] = front.length
    ? back.map((p) => frontSides[nearestSeated(p)!.i])
    : back.length
      ? rowSides(back)
      : [];
  if (back.length) {
    paragraphs.push(
      [
        `Back row — standing behind the ${seat ?? "seated row"}:`,
        ...back.map((p, i) => `- ${capitalize(backName(backSides[i]))}: ${img(p)}.`),
      ].join("\n"),
    );
  }

  // Relationships that pin the arrangement down.
  const relations: string[] = [];
  for (let i = 1; i < front.length - 1; i++) {
    relations.push(
      `${img(front[i])} sits directly between ${img(front[i - 1])} and ${img(front[i + 1])}.`,
    );
  }
  if (front.length >= 2) {
    // "Cushion line" only makes sense for a sofa; anything else: same height.
    const level = seat === "sofa" ? "on the same cushion line" : "at the same height";
    relations.push(
      front.length === 2
        ? `Both are seated ${level}.`
        : `All ${NUMBER_WORDS[front.length]} are seated ${level}.`,
    );
  }
  for (const p of back) {
    const near = nearestSeated(p);
    if (near && near.d < COLUMN_TOLERANCE) {
      const f = front[near.i];
      relations.push(
        `${img(p)} stands behind ${img(f)}, with their face visible above ${img(f)}'s head.`,
      );
    }
  }
  if (front.length && back.length) {
    const taken = new Set(backSides);
    const empty = [...new Set(backSides.map((s) => MIRROR[s]))].filter(
      (s) => !taken.has(s),
    );
    if (empty.length) {
      const names = empty.map((s) => backName(s).toLowerCase().replace(/ /g, "-"));
      relations.push(
        `Keep these positions even though the arrangement is asymmetric; leave the ${listJoin(names)} ${empty.length === 1 ? "position" : "positions"} empty.`,
      );
    }
  }
  if (relations.length) paragraphs.push(relations.join(" "));

  // Identity + skin.
  paragraphs.push(
    solo
      ? "Use the reference for facial structure, apparent age, hairstyle, and complexion. Preserve the person's skin tone and natural skin texture."
      : `Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light ${pair ? "both people" : "everyone"} ${lightPhrase(setting.light)}, but do not give ${pair ? "them" : "everyone"} the same skin tone; they should simply look like they were photographed together under the same light.`,
  );

  // Proportions.
  const proportions = solo
    ? [
        "Keep the head naturally scaled to the neck, shoulders, and torso. Do not enlarge the face to fill the frame.",
      ]
    : [
        `Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make ${pair ? "both heads" : "every head"} the same size.`,
      ];
  if (front.length && back.length) {
    proportions.push(
      "Keep the seated and standing rows close enough to look like one group.",
    );
  }
  paragraphs.push(proportions.join(" "));

  // Scene from the preset: its first sentence is the camera, the rest the
  // environment/light. Layout framing goes right after the camera sentence.
  const scene = scenePrompt.trim();
  const framing = framingFor(front.length, back.length, seat);
  const m = scene.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  paragraphs.push(
    !scene ? framing : m ? `${m[1]} ${framing} ${m[2]}` : `${scene} ${framing}`,
  );

  return paragraphs.join("\n\n");
}

function framingFor(seated: number, standing: number, seat: string | null): string {
  const laps = seated === 1 ? "the seated person's lap" : "the seated people's laps";
  const heads =
    standing === 1
      ? "the standing person's head"
      : standing === 2
        ? "both standing people's heads"
        : "all standing people's heads";
  if (seated && standing) return `Include ${laps} and leave space above ${heads}.`;
  if (standing) {
    // Everyone stands behind the (empty) seat — keep it in frame if it's named.
    const seatPart =
      seat === "sofa"
        ? " and include the top of the sofa backrest"
        : seat
          ? ` and include the ${seat} in front of them`
          : "";
    return `Leave space above ${heads}${seatPart}.`;
  }
  return `Include ${laps} and leave space above ${seated === 1 ? "their head" : "their heads"}.`;
}
