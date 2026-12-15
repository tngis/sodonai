// v2 group-layout prompt (docs/family-presets-fix.md), kept for
// GROUP_PROMPT_VERSION=v2 — prompt work goes into v3. One section per
// responsibility: the references decide WHO, the layout decides WHERE, the
// preset's internal_prompt decides the camera, environment and light, and the
// builder adds wardrobe, framing and photographic realism.
// Same public API as v1 (group-layout-prompt-v1.ts); group-layout-prompt.ts
// picks the version.
import "server-only";

import {
  GROUP_BACK_ROW_MAX_Y,
  type GroupLayout,
  type GroupPerson,
  type GroupScene,
} from "@/lib/group-layout";

// A standing person this close (horizontally) to a seated person stands
// directly behind them.
const COLUMN_TOLERANCE = 0.08;

// Within this middle share of the gap between two seated people, a standing
// person is "between" them rather than offset from one of them.
const GAP_MIDDLE = 0.4;

// No scene info (group_seat column absent) → the original sofa wording.
const LEGACY_SCENE: GroupScene = { seat: "sofa" };

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

interface Attached extends GroupPerson {
  /** 1-based position in the provider attachment list. */
  imageNumber: number;
  standing: boolean;
}

interface Portrait {
  people: Attached[];
  /** Left to right. */
  seated: Attached[];
  /** Left to right. */
  standing: Attached[];
  solo: boolean;
  mixedRows: boolean;
  /** Seat noun ("sofa", "painted wooden bench"); null = name no furniture. */
  seat: string | null;
  scenePrompt: string;
}

// Where a standing person is, relative to the actual seated people.
type StandingSpot =
  | { kind: "direct"; person: Attached }
  | { kind: "between"; left: Attached; right: Attached }
  | { kind: "offset"; person: Attached; direction: "left" | "right" };

type Part = string | false | null | undefined;

const img = (p: Attached) => `Image ${p.imageNumber}`;
const byX = (a: Attached, b: Attached) => a.x - b.x || a.imageNumber - b.imageNumber;

/** The non-empty parts, trimmed, joined by `separator`. */
const join = (separator: string, ...parts: Part[]) =>
  parts
    .filter((p): p is string => typeof p === "string")
    .map((p) => p.trim())
    .filter(Boolean)
    .join(separator);
const sentences = (...parts: Part[]) => join(" ", ...parts);
const section = (title: string, body: string) => (body.trim() ? `${title}:\n${body.trim()}` : "");

// ─── Layout names ────────────────────────────────────────────

// Names for N people in one row, left to right.
const ROW_POSITIONS: Record<number, readonly string[]> = {
  2: ["Left", "Right"],
  3: ["Left", "Center", "Right"],
  4: ["Far left", "Center-left", "Center-right", "Far right"],
  5: ["Far left", "Left", "Center", "Right", "Far right"],
};

function zone(x: number): string {
  if (x < 0.2) return "Far left";
  if (x < 0.4) return "Left";
  if (x <= 0.6) return "Center";
  if (x <= 0.8) return "Right";
  return "Far right";
}

/** Name of row[i]: its left-to-right place; a lone person uses their zone. */
function rowPosition(row: Attached[], i: number): string {
  if (row.length === 1) return zone(row[0].x);
  return ROW_POSITIONS[row.length]?.[i] ?? `Position ${i + 1} from the left`;
}

// ─── Attachments ─────────────────────────────────────────────

/**
 * The attachment list is fixed first (one image per person, in layout order);
 * every "Image N" in the prompt is derived from that final list.
 * `uploadUrls[i]` is the signed URL of uploadPaths[i] (form field file_i).
 */
function resolveAttachments(layout: GroupLayout, uploadUrls: string[]) {
  if (!layout.people.length) throw new Error("Хамгийн багадаа нэг хүний зураг шаардлагатай.");
  const ids = new Set<string>();
  const uploads = new Set<number>();
  const imageUrls: string[] = [];
  const people = layout.people.map((p): Attached => {
    if (ids.has(p.id)) throw new Error(`Хүний ID давхардсан байна (${p.id}).`);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      throw new Error(`Байрлалын координат буруу байна (${p.id}).`);
    }
    if (!Number.isInteger(p.upload) || p.upload < 0) {
      throw new Error(`Зургийн индекс буруу байна (${p.id}).`);
    }
    if (uploads.has(p.upload)) throw new Error(`Нэг зургийг хоёр хүнд оноосон байна (${p.id}).`);
    const url = uploadUrls[p.upload];
    if (!url?.trim()) throw new Error(`Хүний зураг олдсонгүй (${p.id}).`);
    ids.add(p.id);
    uploads.add(p.upload);
    imageUrls.push(url);
    return { ...p, imageNumber: imageUrls.length, standing: p.y < GROUP_BACK_ROW_MAX_Y };
  });
  return { people, imageUrls };
}

function portrait(people: Attached[], scenePrompt: string, setting: GroupScene): Portrait {
  const seated = people.filter((p) => !p.standing).sort(byX);
  const standing = people.filter((p) => p.standing).sort(byX);
  return {
    people,
    seated,
    standing,
    solo: people.length === 1,
    mixedRows: seated.length > 0 && standing.length > 0,
    seat: setting.seat?.trim() || null,
    scenePrompt: scenePrompt.trim(),
  };
}

// ─── Standing positions ──────────────────────────────────────

function nearest(x: number, row: Attached[]): Attached {
  return row.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best));
}

function standingSpot(p: Attached, seated: Attached[]): StandingSpot {
  const near = nearest(p.x, seated);
  if (Math.abs(p.x - near.x) < COLUMN_TOLERANCE) return { kind: "direct", person: near };
  const left = seated.findLast((s) => s.x < p.x);
  const right = seated.find((s) => s.x > p.x);
  if (left && right) {
    const t = (p.x - left.x) / (right.x - left.x);
    const edge = (1 - GAP_MIDDLE) / 2;
    if (t >= edge && t <= 1 - edge) return { kind: "between", left, right };
  }
  return { kind: "offset", person: near, direction: p.x < near.x ? "left" : "right" };
}

/**
 * Only one standing person can be directly behind a seated person — the
 * closest one; anyone else there is offset to its left or right. (Several
 * people may share one wide gap; the left-to-right list keeps them apart.)
 */
function standingSpots(standing: Attached[], seated: Attached[]): StandingSpot[] {
  const spots = standing.map((p) => standingSpot(p, seated));
  const owner = new Map<number, number>(); // seated imageNumber → standing index
  spots.forEach((s, i) => {
    if (s.kind !== "direct") return;
    const prev = owner.get(s.person.imageNumber);
    const d = (k: number) => Math.abs(standing[k].x - s.person.x);
    if (prev === undefined || d(i) < d(prev)) owner.set(s.person.imageNumber, i);
  });
  return spots.map((s, i): StandingSpot => {
    if (s.kind !== "direct") return s;
    const o = owner.get(s.person.imageNumber)!;
    return o === i ? s : { kind: "offset", person: s.person, direction: i < o ? "left" : "right" };
  });
}

function describeSpot(s: StandingSpot): string {
  switch (s.kind) {
    case "direct":
      return `standing directly behind ${img(s.person)}, with their face clearly visible above ${img(s.person)}'s head`;
    case "between":
      return `standing behind and between ${img(s.left)} and ${img(s.right)}, with their face visible above the gap between their heads`;
    case "offset":
      return `standing behind and to the ${s.direction} of ${img(s.person)}`;
  }
}

// ─── Sections ────────────────────────────────────────────────

function task(pt: Portrait): string {
  return pt.solo
    ? "Create one photorealistic portrait of the person in Image 1. The result should look like a genuine professional photograph."
    : `Create one photorealistic family portrait containing exactly ${numberWord(pt.people.length)} people. Include each reference person exactly once, with no additional people. The result should look like a single photograph taken together in the same place at the same moment.`;
}

function identity(pt: Portrait): string {
  return section(
    "Identity",
    sentences(
      pt.solo
        ? "Use Image 1 as the identity reference."
        : "Each image represents one distinct person. Match every face exclusively to its own reference image.",
      "Preserve recognizable facial geometry, eye shape and spacing, nose, lips, jawline, apparent age, complexion, hairstyle, and distinctive features.",
      "Retain natural facial asymmetry, individual skin texture, and existing prescription eyewear.",
      !pt.solo && "Keep identities distinct without blending, swapping, or averaging facial features.",
      "Adapt the reference pose, lighting, clothing, and background to the new portrait without changing who the person is.",
    ),
  );
}

function soloPlacement(pt: Portrait): string {
  const p = pt.people[0];
  const z = zone(p.x).toLowerCase();
  const where = z === "center" ? "near the center of the composition" : `toward the ${z} of the composition`;
  const pose = p.standing
    ? pt.seat
      ? `standing behind the ${pt.seat}`
      : "standing naturally"
    : pt.seat
      ? `seated naturally on the ${pt.seat}`
      : "seated naturally";
  return section("Subject placement", `Image 1 is ${pose}, ${where}.`);
}

function seatedRow(pt: Portrait): string {
  const { seated, seat } = pt;
  if (!seated.length) return "";
  const on = seat ? ` on the ${seated.length > 1 ? "same " : ""}${seat}` : "";
  const how = seated.length > 1 ? `seated side by side${on}, from left to right` : `seated${on}`;
  return [
    `${pt.mixedRows ? "Front row" : "Seated arrangement"} — ${how}:`,
    ...seated.map((p, i) => `- ${rowPosition(seated, i)}: ${img(p)}.`),
  ].join("\n");
}

function standingRow(pt: Portrait): string {
  const { standing, seated, seat } = pt;
  if (!standing.length) return "";
  // Nobody seated: name the standing row by its own left-to-right order.
  if (!seated.length) {
    return [
      `Standing arrangement${seat ? ` behind the ${seat}` : ""}, from left to right:`,
      ...standing.map((p, i) => `- ${rowPosition(standing, i)}: ${img(p)}.`),
    ].join("\n");
  }
  // Each standing person relative to the seated people they actually stand by,
  // exactly as placed — asymmetry included.
  const spots = standingSpots(standing, seated);
  return [
    standing.length > 1 ? "Back row — standing, from left to right:" : "Back row — standing:",
    ...standing.map((p, i) => `- ${img(p)}: ${describeSpot(spots[i])}.`),
  ].join("\n");
}

function groupPlacement(pt: Portrait): string {
  return section(
    "Subject placement",
    join(
      "\n\n",
      sentences(
        "All left and right directions are from the viewer's perspective.",
        "Preserve the specified positions and left-to-right order, including intentional asymmetry.",
        pt.mixedRows && "Keep the standing row close behind the seated row so the subjects form one cohesive group.",
        pt.seated.length > 1 &&
          "Seat everyone in the front row on the same seating surface, with natural differences in body height.",
      ),
      seatedRow(pt),
      standingRow(pt),
    ),
  );
}

function pose(pt: Portrait): string {
  return section(
    "Pose and expression",
    sentences(
      pt.solo
        ? "Use a relaxed, natural portrait pose with the subject looking toward the camera."
        : "Have everyone look toward the camera with relaxed shoulders, comfortable posture, and subtle individual variations in pose.",
      "Use warm, natural expressions and gentle smiles without exaggerating facial features.",
      !pt.solo && "Keep faces fully visible and allow natural shoulder overlap without obscuring anyone's face.",
      pt.seated.length > 0 &&
        `Let ${pt.solo ? "the seated subject rest their hands" : "seated subjects rest their hands"} naturally on their ${pt.solo ? "lap" : "laps"} or beside them.`,
      pt.standing.length > 0 &&
        `Give ${pt.solo ? "the standing subject" : "standing subjects"} relaxed, anatomically natural arm and hand positions.`,
    ),
  );
}

function wardrobe(pt: Portrait): string {
  return section(
    "Wardrobe",
    sentences(
      "Choose realistic, age-appropriate clothing suited to the setting, season, and level of formality.",
      "Retain reference clothing when it suits the scene. Otherwise, replace it with a suitable outfit, including when the original clothing is cropped or unclear.",
      !pt.solo && "Coordinate colors and fabrics across the group while keeping each outfit individually styled.",
      "Use believable fabric texture, natural folds, and a comfortable fit.",
      "Keep faces, hairstyles, and distinctive personal features unobstructed.",
    ),
  );
}

// The preset's internal_prompt, whole: camera, environment and light.
function scene(pt: Portrait): string {
  return section(
    "Camera, environment and lighting",
    pt.scenePrompt ||
      "Photograph the portrait with a level camera and natural portrait perspective. Use soft directional light, realistic colors, and an understated background.",
  );
}

function framing(pt: Portrait): string {
  const { seated, seat, solo, mixedRows } = pt;
  const crop = mixedRows
    ? "Frame the group from the seated subjects' laps to just above the tallest standing subject's head."
    : seated.length
      ? solo
        ? "Include the seated subject's lap and leave comfortable headroom."
        : "Include the seated subjects' laps and leave comfortable headroom above everyone."
      : seat
        ? `Include the upper portion of the ${seat} in the foreground and leave comfortable headroom above the standing ${solo ? "subject" : "subjects"}.`
        : solo
          ? "Use a balanced three-quarter portrait with comfortable headroom."
          : "Use a balanced three-quarter group portrait with comfortable headroom.";
  return section(
    "Framing",
    sentences(
      crop,
      `Keep the ${solo ? "subject" : "group"} prominent while retaining enough of the environment to establish the setting.`,
      "Allow natural breathing room around the outer edges of the composition.",
      "Avoid cutting through faces, hands, or major joints.",
    ),
  );
}

function realism(pt: Portrait): string {
  return section(
    "Photographic realism",
    sentences(
      "Maintain anatomically believable head-to-body proportions, natural hands, and realistic posture.",
      // Kept from v1: reference faces otherwise tend to come out oversized.
      pt.solo
        ? "Keep the head naturally scaled to the neck, shoulders, and torso; do not enlarge the face to fill the frame."
        : "Keep each head naturally scaled to its own neck, shoulders, and torso; do not enlarge faces to fill the frame.",
      !pt.solo && "Respect individual differences in age, build, height, and head size.",
      pt.mixedRows && "Use consistent perspective and believable depth between the seated and standing rows.",
      "Keep facial details sharp with natural skin texture and subtle imperfections.",
      "Match light direction, exposure, color temperature, contact shadows, and depth of field throughout the photograph.",
      !pt.solo && "Preserve individual skin tones under the same shared lighting.",
      "The final image should feel like an authentic camera photograph rather than a composite or heavily retouched portrait.",
    ),
  );
}

// ─── Public API ──────────────────────────────────────────────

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
  const { people, imageUrls } = resolveAttachments(layout, uploadUrls);
  const pt = portrait(people, scenePrompt, groupScene ?? LEGACY_SCENE);
  return {
    imageUrls,
    prompt: join(
      "\n\n",
      task(pt),
      identity(pt),
      pt.solo ? soloPlacement(pt) : groupPlacement(pt),
      pose(pt),
      wardrobe(pt),
      scene(pt),
      framing(pt),
      realism(pt),
    ),
  };
}
