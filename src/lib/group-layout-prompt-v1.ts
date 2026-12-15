// v1 group-layout prompt — the builder in use until v2 (2026-12-15), kept as
// it was so GROUP_PROMPT_VERSION=v1 restores it (see group-layout-prompt.ts).
// Don't change it: prompt work goes into group-layout-prompt-v2.ts.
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

/** "left", "middle", "center-left" — a seat's name inside a sentence. */
const seatWord = (side: Side) => (side === "center" ? "middle" : side);

// Where a standing person is, relative to the seated row (sorted by x).
type BackSpot =
  | { kind: "seat"; side: Side }
  // Behind the gap between seated i and i+1; `center` = the row's middle gap.
  | { kind: "gap"; i: number; center: boolean };

// Within this middle share of the gap between two seated people, a standing
// person is "between" them rather than behind one of them.
const GAP_MIDDLE = 0.4;

function backSpotFor(
  x: number,
  front: { x: number }[],
  near: { i: number; d: number },
): BackSpot {
  const sides = rowSides(front);
  const behind = (i: number): BackSpot => ({ kind: "seat", side: sides[i] });
  if (near.d < COLUMN_TOLERANCE || front.length < 2) return behind(near.i);
  const j = front.findIndex((f) => f.x > x); // first seated person to the right
  if (j <= 0) return behind(near.i); // beyond either end of the row
  const t = (x - front[j - 1].x) / (front[j].x - front[j - 1].x);
  const edge = (1 - GAP_MIDDLE) / 2;
  if (t < edge) return behind(j - 1);
  if (t > 1 - edge) return behind(j);
  return { kind: "gap", i: j - 1, center: 2 * (j - 1) + 2 === front.length };
}

// No scene info (group_seat column absent) → the original sofa wording.
const LEGACY_SCENE: GroupScene = { seat: "sofa" };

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
 * (camera, lighting, environment) section. `groupScene` (group_seat) names
 * the seat the layout text refers to, so it matches the scene.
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
// scene text supplies environment, light and camera, never poses. Clothing
// follows the scene: a reference outfit is kept only when it fits.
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

  // Back row: each standing person is either behind one seat (nearest seated
  // person, "back left") or behind the gap between two neighbouring seats
  // ("back center" between two seats) — exactly as placed, never re-spread to
  // look symmetric. With nobody seated, name by row order.
  const nearestSeated = (p: Attached) =>
    front.reduce<{ i: number; d: number } | null>((best, f, i) => {
      const d = Math.abs(f.x - p.x);
      return !best || d < best.d ? { i, d } : best;
    }, null);
  let backSpots: BackSpot[] = front.length
    ? back.map((p) => backSpotFor(p.x, front, nearestSeated(p)!))
    : rowSides(back).map((side) => ({ kind: "seat", side }));
  // Two people can't both stand "between" the same two seats — those fall
  // back to the seat each one is nearest (left one left, right one right).
  const gapCount = new Map<number, number>();
  for (const s of backSpots) if (s.kind === "gap") gapCount.set(s.i, (gapCount.get(s.i) ?? 0) + 1);
  backSpots = backSpots.map((s, k) =>
    s.kind === "gap" && gapCount.get(s.i)! > 1
      ? { kind: "seat", side: frontSides[nearestSeated(back[k])!.i] }
      : s,
  );
  const spotLabel = (spot: BackSpot) =>
    spot.kind === "seat"
      ? capitalize(backName(spot.side))
      : spot.center
        ? "Back center"
        : `Back, between the ${seatWord(frontSides[spot.i])} and ${seatWord(frontSides[spot.i + 1])} seats`;
  if (back.length) {
    paragraphs.push(
      [
        `Back row — standing behind the ${seat ?? "seated row"}:`,
        ...back.map((p, i) => `- ${spotLabel(backSpots[i])}: ${img(p)}.`),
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
  back.forEach((p, k) => {
    const spot = backSpots[k];
    if (spot.kind === "gap") {
      const [l, r] = [front[spot.i], front[spot.i + 1]];
      relations.push(
        `${img(p)} stands behind and between ${img(l)} and ${img(r)}, with their face visible above the gap between their heads.`,
      );
      return;
    }
    const near = nearestSeated(p);
    if (near && near.d < COLUMN_TOLERANCE) {
      const f = front[near.i];
      relations.push(
        `${img(p)} stands behind ${img(f)}, with their face visible above ${img(f)}'s head.`,
      );
    }
  });
  if (front.length && back.length) {
    // A spot is "empty" when its mirror image across the row's center has
    // nobody: seats mirror by side name, gaps by gap index.
    const key = (s: BackSpot) => (s.kind === "seat" ? `seat:${s.side}` : `gap:${s.i}`);
    const taken = new Set(backSpots.map(key));
    const empty = new Map<string, BackSpot>();
    for (const s of backSpots) {
      const m: BackSpot =
        s.kind === "seat"
          ? { kind: "seat", side: MIRROR[s.side] }
          : { kind: "gap", i: front.length - 2 - s.i, center: s.center };
      if (!taken.has(key(m))) empty.set(key(m), m);
    }
    if (empty.size) {
      const spots = [...empty.values()];
      const seatOnly = spots.every((s) => s.kind === "seat");
      const what = seatOnly
        ? `the ${listJoin(spots.map((s) => backName((s as { side: Side }).side).toLowerCase().replace(/ /g, "-")))} ${spots.length === 1 ? "position" : "positions"}`
        : listJoin(
            spots.map((s) =>
              s.kind === "seat"
                ? `the ${backName(s.side).toLowerCase().replace(/ /g, "-")} position`
                : `the back spot between the ${seatWord(frontSides[s.i])} and ${seatWord(frontSides[s.i + 1])} seats`,
            ),
          );
      relations.push(
        `Keep these positions even though the arrangement is asymmetric; leave ${what} empty.`,
      );
    }
  }
  if (relations.length) paragraphs.push(relations.join(" "));

  // Identity + skin.
  paragraphs.push(
    solo
      ? "Use the reference for facial structure, apparent age, hairstyle, and complexion. Preserve the person's skin tone and natural skin texture."
      : `Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light ${pair ? "both people" : "everyone"} with the same light described in the scene, but do not give ${pair ? "them" : "everyone"} the same skin tone; they should simply look like they were photographed together under the same light.`,
  );

  // Clothing. References are everyday photos (selfies, crops, home or gym
  // clothes): an outfit is kept only when it already fits the scene, otherwise
  // the person is dressed for it — never at the cost of identity.
  paragraphs.push(
    [
      "Clothing must suit the scene's setting, season, and formality.",
      solo
        ? "Keep the person's own outfit from the reference only if it already suits the scene; otherwise (for example sleepwear, sportswear, a uniform, swimwear, or clothes for the wrong season) replace it with a natural, age-appropriate outfit that fits the scene. If the reference shows little or none of the clothing, dress the person for the scene."
        : "Keep each person's own outfit from their reference only if it already suits the scene; otherwise (for example sleepwear, sportswear, a uniform, swimwear, or clothes for the wrong season) replace it with a natural, age-appropriate outfit that fits the scene. If a reference shows little or none of a person's clothing, dress them for the scene.",
      solo
        ? ""
        : pair
          ? "Coordinate both outfits so they look good together, but do not dress them identically."
          : "Coordinate everyone's outfits so the group looks harmonious, but do not dress everyone identically.",
      `Changing clothes must not change ${solo ? "the person's" : pair ? "either person's" : "anyone's"} face, hairstyle, eyeglasses, apparent age, or build; do not add ${solo ? "a hat or accessories that hide the face" : "hats or accessories that hide faces"} or hair.`,
    ]
      .filter(Boolean)
      .join(" "),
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
