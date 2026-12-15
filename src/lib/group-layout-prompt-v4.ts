// v4 group-layout prompt, the default: v3 (docs/family-presets-fix-v2.md) plus
// the head-to-body proportion correction of docs/family-presets-fix-v3.md —
// references set identity, not head scale; each head is scaled to its own
// body; one camera projection scales whole bodies. Framing, wardrobe and the
// layout text are v3's, unchanged.
// Each source has one job: the references decide WHO a person is, the layout
// decides WHERE they are and whether they sit or stand, the preset's
// internal_prompt decides camera, environment and light, group_seat names the
// furniture, and group_wardrobe decides how everyone is dressed. The builder
// adds anatomy, framing and photographic realism.
// Same public API and spatial resolver as v2/v3; group-layout-prompt.ts picks
// the version.
import "server-only";

import {
  GROUP_BACK_ROW_MAX_Y,
  type GroupLayout,
  type GroupPerson,
  type GroupScene,
} from "@/lib/group-layout";
import { DEFAULT_WARDROBE, type GroupWardrobe } from "@/lib/group-wardrobe";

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
  /** Validated preset wardrobe, or the adaptive fallback. */
  wardrobe: GroupWardrobe;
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
    // Copied, so no request shares (or mutates) the cached preset's arrays.
    wardrobe: copyWardrobe(setting.wardrobe ?? DEFAULT_WARDROBE),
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
      return `stands naturally behind ${img(s.person)}, with their face unobstructed`;
    case "between":
      return `stands behind the gap between ${img(s.left)} and ${img(s.right)}`;
    case "offset":
      return `stands behind and to the ${s.direction} of ${img(s.person)}`;
  }
}

function copyWardrobe(w: GroupWardrobe): GroupWardrobe {
  return { ...w, palette: w.palette && [...w.palette], exclude: w.exclude && [...w.exclude] };
}

/** "a", "a and b", "a, b, and c". */
function listJoin(items: string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/** End a configured fragment as a sentence. */
const asSentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

// ─── Sections ────────────────────────────────────────────────

function task(pt: Portrait): string {
  return pt.solo
    ? "Create one photorealistic portrait of the person in Image 1. The result should look like a genuine professional photograph."
    : `Create one photorealistic family portrait containing exactly ${numberWord(pt.people.length)} people. Include each reference person exactly once, with no additional people. The result should look like a single professional photograph taken together in the same place at the same moment.`;
}

function identity(pt: Portrait): string {
  const { mode } = pt.wardrobe;
  return section(
    "Reference identity",
    sentences(
      pt.solo
        ? "Use Image 1 as the person's identity reference."
        : "Each reference image represents one distinct person. Match every face exclusively to its own reference image.",
      "Preserve recognizable facial geometry, eye shape and spacing, nose, lips, jawline, apparent age, complexion, natural hair characteristics, and distinctive facial features.",
      "Retain individual facial asymmetry, natural skin texture, visible age characteristics, prescription eyewear, and recognizable body build where visible.",
      // Identity ≠ scale: selfies and close crops otherwise come out as
      // oversized heads.
      "Preserve internal facial geometry and recognizable facial shape independently of the overall physical scale of the head.",
      pt.solo
        ? "Use the reference to establish identity, not absolute head size or facial prominence within the new composition."
        : "Use the references to establish identity, not absolute head size or facial prominence within the new composition.",
      "Disregard differences in source-image crop, magnification, selfie perspective, and head-to-frame occupancy when determining physical subject scale.",
      !pt.solo && "Keep identities distinct without blending, swapping, or averaging facial features.",
      mode === "replace" &&
        "The reference images establish personal identity, not wardrobe. Reconstruct the clothing and pose specifically for this new portrait session.",
      mode === "adaptive" && "Reference clothing is secondary to the intended styling of the new portrait.",
      "Use the new scene's camera perspective and illumination.",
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
  // Nobody seated: name the standing row by its own order — no imaginary
  // seated people.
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
    ...standing.map((p, i) => `- ${img(p)} ${describeSpot(spots[i])}.`),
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
        pt.mixedRows &&
          "Arrange the standing subjects naturally behind the seated subjects with enough physical space for upright posture and realistic body depth. The back row occupies a slightly deeper plane than the seated row while remaining close enough to form one connected family group.",
        pt.seated.length > 1 &&
          "Seat the front-row subjects on the same seating surface with natural differences in torso height and body proportions.",
      ),
      seatedRow(pt),
      standingRow(pt),
    ),
  );
}

const FALLBACK_DRESS_CODE =
  "Polished, age-appropriate clothing deliberately selected for the setting, season, and occasion.";

function wardrobe(pt: Portrait): string {
  const { mode, dressCode, direction, palette = [], exclude = [] } = pt.wardrobe;

  // Preserve: the references ARE the wardrobe — no replacement, no generic
  // accessory removal, no exclusions that would contradict it.
  if (mode === "preserve") {
    return section(
      "Wardrobe",
      sentences(
        pt.solo
          ? "Preserve the original clothing, colors, and visible garment details from the reference image."
          : "Preserve the original clothing, colors, and visible garment details from each person's own reference image.",
        "Reconstruct cropped portions naturally with believable fabric texture, fit, folds, and lighting.",
      ),
    );
  }

  const instruction =
    mode === "replace"
      ? pt.solo
        ? "Replace the original reference outfit with a newly selected outfit specifically styled for this portrait session."
        : "Replace the original clothing of every reference person. Dress every individual in a newly selected outfit specifically styled for this portrait session."
      : `Retain reference garments only when they already satisfy the intended dress code, ${palette.length ? "palette, " : ""}season, and level of formality. Replace unsuitable or incomplete outfits.`;

  return section(
    "Wardrobe and styling",
    sentences(
      instruction,
      `Dress code: ${asSentence(dressCode || FALLBACK_DRESS_CODE)}`,
      direction && asSentence(direction),
      palette.length > 0 && `Coordinate the wardrobe using a balanced selection of ${listJoin(palette)}.`,
      !pt.solo &&
        "Give each person an individual outfit while maintaining a cohesive family color palette. Avoid identical matching outfits.",
      "Use realistic garment construction, comfortable sizing, natural fabric texture, and believable folds.",
      "Remove incidental bags, backpack straps, and unrelated equipment.",
      exclude.length > 0 && `Exclude ${listJoin(exclude)}.`,
      "Preserve facial identity, apparent age, natural body build, prescription eyewear, and meaningful personal or cultural features independently of clothing changes.",
    ),
  );
}

function pose(pt: Portrait): string {
  const { solo, seated, standing, mixedRows } = pt;
  return section(
    "Pose and expression",
    sentences(
      solo
        ? "Use a relaxed professional portrait pose with the subject looking toward the camera."
        : "Pose the family as a professional portrait photographer would, with everyone looking toward the camera.",
      "Use comfortable posture, relaxed shoulders, natural head positions, and subtle individual variations in body angle.",
      "Keep expressions warm and authentic, with relaxed eyes and gentle natural smiles.",
      seated.length > 0 &&
        (seated.length === 1
          ? "The seated subject sits comfortably upright with their weight supported by the seating surface, natural shoulder alignment, and hands resting comfortably on their lap or beside them."
          : "Seated subjects sit comfortably upright with their weight supported by the seating surface, natural shoulder alignment, and hands resting comfortably on their laps or beside them."),
      standing.length > 0 &&
        (standing.length === 1
          ? "The standing subject remains upright with their weight naturally supported through their legs, shoulders relaxed, and head balanced naturally above the neck."
          : "Standing subjects remain upright with their weight naturally supported through their legs, shoulders relaxed, and heads balanced naturally above their necks."),
      mixedRows &&
        `Keep ${standing.length === 1 ? "the standing subject" : "standing subjects"} upright rather than bending forward over the seated ${seated.length === 1 ? "subject" : "subjects"} or lowering ${standing.length === 1 ? "their head" : "their heads"} to match the front row.`,
      !solo && "Allow subtle inward body angles and natural shoulder overlap while keeping every face clearly visible.",
      !solo &&
        "Allow gentle physical contact only where anatomically comfortable, with believable arm length and natural hand placement.",
    ),
  );
}

function anatomy(pt: Portrait): string {
  const { solo, mixedRows, standing, seat } = pt;
  return section(
    "Anatomical scale and body proportions",
    sentences(
      solo
        ? "Construct the person as a complete, physically coherent human body with natural, age-appropriate proportions, establishing their overall body structure and physical scale as a coherent whole."
        : "Construct each person as a complete, physically coherent human body with natural, age-appropriate proportions, establishing their overall body structure and physical scale as a coherent whole.",
      solo
        ? "Scale the head naturally in relation to the person's own neck, collarbones, shoulder structure, ribcage, chest, and torso, rather than according to facial prominence in the reference photograph."
        : "Scale each head naturally in relation to its own neck, collarbones, shoulder structure, ribcage, chest, and torso, rather than according to facial prominence in the reference photograph.",
      "Keep the head proportionate to the supporting body, without an oversized-head or undersized-torso appearance.",
      "Maintain a continuous anatomical transition from the skull through the neck, collarbones, and shoulders into the upper torso.",
      "Preserve individual facial shape and recognizable body build without artificially widening shoulders, stretching necks, compressing torsos, or reshaping faces.",
      !solo &&
        "Respect natural differences in head size, body build, and height across individuals rather than equalizing or independently magnifying faces.",
      "Maintain age-appropriate head-to-body proportions, including the naturally different proportions of children when present.",
      mixedRows &&
        `Standing subjects retain their full natural torso length and coherent body structure even where partially hidden behind the seated row${seat ? ` or the ${seat}` : " or furniture"}.`,
      mixedRows && "Apply natural physical occlusion without shortening or flattening the underlying standing bodies.",
      standing.length > 1 &&
        "Allow standing head heights and shoulder lines to vary naturally with individual height and posture.",
      "Maintain anatomically connected shoulders, elbows, forearms, wrists, and hands, including partially occluded limbs.",
    ),
  );
}

// The preset's internal_prompt, whole: camera, environment and light. Its
// lens/perspective is kept — the builder adds no lens of its own.
function scene(pt: Portrait): string {
  return section(
    "Camera, environment and lighting",
    pt.scenePrompt ||
      "Use a level camera and a natural portrait perspective. Use soft directional illumination, realistic colors, and an understated background.",
  );
}

function framing(pt: Portrait): string {
  const { seated, standing, seat, solo, mixedRows } = pt;
  const crop = mixedRows
    ? "Use a moderately wide, balanced family portrait composition. Include the seated subjects' laps and naturally visible resting hands, with comfortable headroom above the tallest standing subject."
    : seated.length
      ? solo
        ? "Include the seated subject's lap, naturally visible hands, and comfortable headroom."
        : "Include the seated subjects' laps and naturally visible hands with comfortable headroom."
      : standing.length && seat
        ? `Include the upper portion of the ${seat} in the foreground while preserving natural standing proportions and comfortable headroom.`
        : solo
          ? "Use a balanced three-quarter portrait with comfortable headroom."
          : "Use a balanced three-quarter group portrait with comfortable headroom.";
  return section(
    "Camera framing",
    sentences(
      crop,
      solo
        ? "Leave sufficient breathing room above the head and around the shoulders."
        : "Leave sufficient breathing room above the heads and around the outer shoulders.",
      `Keep the ${solo ? "subject" : "subjects"} prominent without filling the frame edge to edge.`,
      `Choose a camera distance that comfortably accommodates the entire ${solo ? "pose" : "arrangement"}.`,
      "If more space is needed, move the camera farther back rather than compressing bodies, enlarging heads, or forcing unnatural poses.",
      "Avoid awkward crops through visible hands, wrists, elbows, or other major joints.",
    ),
  );
}

function realism(pt: Portrait): string {
  const { solo, mixedRows, seated, seat } = pt;
  return section(
    "Photographic realism",
    sentences(
      "Render the portrait as a single authentic camera photograph with physically consistent perspective, scale, depth, and illumination.",
      !solo &&
        "Render every subject through one consistent camera projection and coherent real-world scale, independent of the original reference photograph's magnification.",
      mixedRows &&
        "Apply natural depth-dependent perspective scaling to each subject's entire body, keeping the head, shoulders, and torso at the same physical scale relative to one another.",
      `Keep ${solo ? "the face and eyes" : "all faces and eyes"} clearly focused with sufficient depth of field.`,
      "Preserve natural pores, fine wrinkles, skin texture, and realistic tonal variation.",
      !solo && "Preserve individual complexions and skin tones under the same shared lighting.",
      `Match light direction, softness, exposure, and color temperature across ${solo ? "the face" : "faces"}, clothing, hair, and ${seat ? `the ${seat}` : "surroundings"}.`,
      "Include natural contact shadows, subtle ambient occlusion, and believable light falloff.",
      seated.length > 0 &&
        `Show realistic interaction between ${seated.length === 1 ? "the seated body" : "seated bodies"}, clothing, and ${seat ? `the ${seat}` : "the supporting surface"}.`,
      "Maintain realistic fabric texture and clean subject edges without artificial cutout outlines.",
      "Use restrained professional retouching without plastic skin, excessive smoothing, or an artificial composite appearance.",
      "Deliver a clean finished photograph without added captions, watermarks, borders, or collage elements.",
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
      // Body structure before decorative styling.
      anatomy(pt),
      wardrobe(pt),
      pose(pt),
      scene(pt),
      framing(pt),
      realism(pt),
    ),
  };
}
