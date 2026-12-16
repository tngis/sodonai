// ─────────────────────────────────────────────────────────────
// Group Layout Prompt Builder — v5
// ─────────────────────────────────────────────────────────────
//
// Subject-first, photography-driven portrait generation.
//
// Instruction ownership:
//
// Reference images  → identity and recognizable appearance
// Layout            → person mapping, position and row
// Group seat        → seating furniture
// Proportions       → physical scale and anatomy
// Pose              → posture and expression
// Group wardrobe    → clothing and styling
// Internal prompt   → camera, environment and lighting
// Output ratio      → aspect ratio and orientation
// Composition       → framing and focus
// Finish            → photographic integration and detail
//
// Design principles:
//
// - Preserve identity independently of reference magnification.
// - Scale each head relative to its own supporting body.
// - Apply camera perspective to whole bodies, not isolated faces.
// - Keep instructions in their owning sections.
// - Avoid redundant or competing photographic instructions.
// - Preserve v4 attachment mapping and spatial resolution.
// - Never infer age, gender, ethnicity or family relationships
//   from layout positions.
//
// Backward-compatible public API with optional outputRatio.
//
// ─────────────────────────────────────────────────────────────

import "server-only";

import {
  GROUP_BACK_ROW_MAX_Y,
  type GroupLayout,
  type GroupPerson,
  type GroupScene,
} from "@/lib/group-layout";

import { DEFAULT_WARDROBE, type GroupWardrobe } from "@/lib/group-wardrobe";

// ─── Constants ───────────────────────────────────────────────

// A standing person within this horizontal distance of a
// seated person is considered directly behind them.
const COLUMN_TOLERANCE = 0.08;

// Within this middle share of the gap between two seated
// people, a standing person is considered between them.
const GAP_MIDDLE = 0.4;

// Preserve legacy sofa behavior when no scene is supplied.
const LEGACY_SCENE: GroupScene = {
  seat: "sofa",
};

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

const FALLBACK_DRESS_CODE =
  "Polished, age-appropriate clothing suited to the setting, season, and occasion.";

const FALLBACK_SCENE =
  "Use a level camera with a natural portrait perspective. Choose an understated background and soft directional lighting with natural color reproduction.";

// ─── Types ───────────────────────────────────────────────────

interface Attached extends GroupPerson {
  /**
   * One-based position in the final provider attachment list.
   */
  imageNumber: number;

  /**
   * True when the person belongs to the standing row.
   */
  standing: boolean;
}

interface Portrait {
  /**
   * People in provider attachment order.
   */
  people: Attached[];

  /**
   * Seated people, ordered from left to right.
   */
  seated: Attached[];

  /**
   * Standing people, ordered from left to right.
   */
  standing: Attached[];

  /**
   * Exactly one person.
   */
  solo: boolean;

  /**
   * Both seated and standing rows are present.
   */
  mixedRows: boolean;

  /**
   * Furniture noun, e.g. "sofa" or "painted wooden bench".
   * Null means no furniture should be explicitly named.
   */
  seat: string | null;

  /**
   * Preset-specific camera, environment and lighting.
   */
  scenePrompt: string;

  /**
   * Validated preset wardrobe or adaptive fallback.
   */
  wardrobe: GroupWardrobe;

  /**
   * Optional output aspect ratio, e.g. "4:3".
   */
  outputRatio: string | null;
}

type StandingSpot =
  | {
      kind: "direct";
      person: Attached;
    }
  | {
      kind: "between";
      left: Attached;
      right: Attached;
    }
  | {
      kind: "offset";
      person: Attached;
      direction: "left" | "right";
    };

type Part = string | false | null | undefined;

// ─── General helpers ─────────────────────────────────────────

const numberWord = (n: number): string => NUMBER_WORDS[n] ?? String(n);

const img = (p: Attached): string => `Image ${p.imageNumber}`;

const byX = (a: Attached, b: Attached): number =>
  a.x - b.x || a.imageNumber - b.imageNumber;

/**
 * Trim and join non-empty prompt fragments.
 */
const join = (separator: string, ...parts: Part[]): string =>
  parts
    .filter((p): p is string => typeof p === "string")
    .map((p) => p.trim())
    .filter(Boolean)
    .join(separator);

/**
 * Join prompt fragments as a paragraph.
 */
const sentences = (...parts: Part[]): string => join(" ", ...parts);

/**
 * Produce a titled section only when the body is non-empty.
 */
const section = (title: string, body: string): string =>
  body.trim() ? `${title}:\n${body.trim()}` : "";

/**
 * End a configured text fragment as a sentence.
 */
const asSentence = (value: string): string => {
  const text = value.trim();

  if (!text) return "";

  return /[.!?]$/.test(text) ? text : `${text}.`;
};

/**
 * Format a natural-language list.
 *
 * ["a"]           → "a"
 * ["a", "b"]      → "a and b"
 * ["a", "b", "c"] → "a, b, and c"
 */
function listJoin(items: string[]): string {
  if (items.length <= 2) {
    return items.join(" and ");
  }

  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/**
 * Copy wardrobe configuration so requests never share
 * mutable preset arrays.
 */
function copyWardrobe(w: GroupWardrobe): GroupWardrobe {
  return {
    ...w,
    palette: w.palette && [...w.palette],
    exclude: w.exclude && [...w.exclude],
  };
}

// ─── Layout names ────────────────────────────────────────────

const ROW_POSITIONS: Record<number, readonly string[]> = {
  2: ["Left", "Right"],

  3: ["Left", "Center", "Right"],

  4: ["Far left", "Center-left", "Center-right", "Far right"],

  5: ["Far left", "Left", "Center", "Right", "Far right"],
};

/**
 * Convert a normalized horizontal position into a visual zone.
 */
function zone(x: number): string {
  if (x < 0.2) return "Far left";
  if (x < 0.4) return "Left";
  if (x <= 0.6) return "Center";
  if (x <= 0.8) return "Right";

  return "Far right";
}

/**
 * Name a person's left-to-right position within a row.
 *
 * A lone person uses their actual horizontal zone.
 */
function rowPosition(row: Attached[], i: number): string {
  if (row.length === 1) {
    return zone(row[0].x);
  }

  return ROW_POSITIONS[row.length]?.[i] ?? `Position ${i + 1} from the left`;
}

// ─── Attachment resolution ──────────────────────────────────

/**
 * Resolve the provider attachment list before generating any
 * prompt text.
 *
 * Every Image N reference must correspond to the final
 * imageUrls[N - 1] attachment.
 *
 * uploadUrls[i] is the signed URL for uploadPaths[i].
 *
 * Layout order determines provider attachment order.
 * Visual row sorting never changes attachment numbering.
 */
function resolveAttachments(
  layout: GroupLayout,
  uploadUrls: string[],
): {
  people: Attached[];
  imageUrls: string[];
} {
  if (!layout.people.length) {
    throw new Error("Хамгийн багадаа нэг хүний зураг шаардлагатай.");
  }

  const ids = new Set<string>();
  const uploads = new Set<number>();
  const imageUrls: string[] = [];

  const people = layout.people.map((p): Attached => {
    if (ids.has(p.id)) {
      throw new Error(`Хүний ID давхардсан байна (${p.id}).`);
    }

    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      throw new Error(`Байрлалын координат буруу байна (${p.id}).`);
    }

    if (!Number.isInteger(p.upload) || p.upload < 0) {
      throw new Error(`Зургийн индекс буруу байна (${p.id}).`);
    }

    if (uploads.has(p.upload)) {
      throw new Error(`Нэг зургийг хоёр хүнд оноосон байна (${p.id}).`);
    }

    const url = uploadUrls[p.upload];

    if (!url?.trim()) {
      throw new Error(`Хүний зураг олдсонгүй (${p.id}).`);
    }

    ids.add(p.id);
    uploads.add(p.upload);

    imageUrls.push(url);

    return {
      ...p,
      imageNumber: imageUrls.length,
      standing: p.y < GROUP_BACK_ROW_MAX_Y,
    };
  });

  return {
    people,
    imageUrls,
  };
}

// ─── Portrait context ────────────────────────────────────────

/**
 * Build a normalized portrait context shared by all sections.
 */
function portrait(
  people: Attached[],
  scenePrompt: string,
  setting: GroupScene,
  outputRatio?: string | null,
): Portrait {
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

    wardrobe: copyWardrobe(setting.wardrobe ?? DEFAULT_WARDROBE),

    outputRatio: outputRatio?.trim() || null,
  };
}

// ─── Standing position resolver ──────────────────────────────

/**
 * Find the nearest person by horizontal position.
 */
function nearest(x: number, row: Attached[]): Attached {
  return row.reduce((best, p) =>
    Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best,
  );
}

/**
 * Resolve a standing person's position relative to the
 * actual seated people.
 *
 * Preserves the v4 spatial resolution rules.
 */
function standingSpot(p: Attached, seated: Attached[]): StandingSpot {
  const near = nearest(p.x, seated);

  if (Math.abs(p.x - near.x) < COLUMN_TOLERANCE) {
    return {
      kind: "direct",
      person: near,
    };
  }

  const left = seated.findLast((s) => s.x < p.x);

  const right = seated.find((s) => s.x > p.x);

  if (left && right) {
    const t = (p.x - left.x) / (right.x - left.x);

    const edge = (1 - GAP_MIDDLE) / 2;

    if (t >= edge && t <= 1 - edge) {
      return {
        kind: "between",
        left,
        right,
      };
    }
  }

  return {
    kind: "offset",
    person: near,
    direction: p.x < near.x ? "left" : "right",
  };
}

/**
 * Only one standing person may occupy the direct position
 * behind a given seated person.
 *
 * The closest standing person owns the direct position.
 * Additional people are offset to their left or right.
 *
 * Several people may share a sufficiently wide gap.
 * Their left-to-right ordering keeps them distinct.
 */
function standingSpots(
  standing: Attached[],
  seated: Attached[],
): StandingSpot[] {
  const spots = standing.map((p) => standingSpot(p, seated));

  // Seated imageNumber → standing row index.
  const owner = new Map<number, number>();

  spots.forEach((s, i) => {
    if (s.kind !== "direct") return;

    const prev = owner.get(s.person.imageNumber);

    const distance = (k: number): number =>
      Math.abs(standing[k].x - s.person.x);

    if (prev === undefined || distance(i) < distance(prev)) {
      owner.set(s.person.imageNumber, i);
    }
  });

  return spots.map((s, i): StandingSpot => {
    if (s.kind !== "direct") {
      return s;
    }

    const directOwner = owner.get(s.person.imageNumber)!;

    if (directOwner === i) {
      return s;
    }

    return {
      kind: "offset",
      person: s.person,
      direction: i < directOwner ? "left" : "right",
    };
  });
}

/**
 * Describe a standing person's location without repeating
 * posture, anatomy or face visibility instructions.
 */
function describeSpot(spot: StandingSpot): string {
  switch (spot.kind) {
    case "direct":
      return `directly behind ${img(spot.person)}`;

    case "between":
      return `behind the gap between ${img(spot.left)} and ${img(spot.right)}`;

    case "offset":
      return `behind and to the ${spot.direction} of ${img(spot.person)}`;
  }
}

// ─────────────────────────────────────────────────────────────
// PROMPT SECTIONS
// ─────────────────────────────────────────────────────────────

// ─── 1. Output task ─────────────────────────────────────────

/**
 * Define the output type and exact subject count.
 *
 * Do not describe identity details, clothing, anatomy,
 * camera settings or scene styling here.
 */
function task(pt: Portrait): string {
  if (pt.solo) {
    return "Create one photorealistic professional portrait of the person in Image 1, with no other people.";
  }

  return sentences(
    `Create one photorealistic professional family portrait of exactly ${numberWord(
      pt.people.length,
    )} people.`,

    "Include each reference person exactly once, with no additional or duplicated people.",

    "The result should look like a single photograph taken together at the same moment.",
  );
}

// ─── 2. Identity preservation ────────────────────────────────

/**
 * References establish WHO each person is.
 *
 * Physical scale is handled separately by proportions().
 * Clothing is handled exclusively by wardrobe().
 */
function identity(pt: Portrait): string {
  return section(
    "Identity preservation",

    sentences(
      pt.solo
        ? "Preserve the person's recognizable identity from Image 1."
        : "Match each person exclusively to their assigned reference image. Keep identities distinct without blending, averaging, or swapping facial features.",

      "Preserve facial shape, eye shape and spacing, nose, lips, jawline, natural asymmetry, apparent age, complexion, hair characteristics, and distinctive features.",

      "Retain prescription eyewear, meaningful personal or cultural features, and recognizable body build where visible.",

      pt.solo
        ? "Use the reference for identity, not the original pose, background, lighting, or camera perspective."
        : "Use the references for identity, not the original poses, backgrounds, lighting, or camera perspectives.",
    ),
  );
}

// ─── 3. Subject placement ────────────────────────────────────

/**
 * Describe the placement of a single person.
 */
function soloPlacement(pt: Portrait): string {
  const p = pt.people[0];

  const z = zone(p.x).toLowerCase();

  const position =
    z === "center"
      ? "near the center of the frame"
      : `toward the ${z} of the frame`;

  const placement = p.standing
    ? pt.seat
      ? `standing behind the ${pt.seat}`
      : "standing"
    : pt.seat
      ? `seated on the ${pt.seat}`
      : "seated";

  return section(
    "Subject placement",

    `Place the subject ${position}, ${placement}.`,
  );
}

/**
 * Describe the seated row from left to right.
 */
function seatedRow(pt: Portrait): string {
  const { seated, seat, mixedRows } = pt;

  if (!seated.length) {
    return "";
  }

  const furniture = seat
    ? ` on the ${seated.length > 1 ? "same " : ""}${seat}`
    : "";

  const arrangement =
    seated.length > 1
      ? `seated side by side${furniture}, from left to right`
      : `seated${furniture}`;

  const title = mixedRows ? "Front row" : "Seated row";

  return [
    `${title} — ${arrangement}:`,

    ...seated.map((p, i) => `- ${rowPosition(seated, i)}: ${img(p)}.`),
  ].join("\n");
}

/**
 * Describe the standing row.
 *
 * When seated people exist, standing positions are relative
 * to the actual seated people.
 *
 * Otherwise, use the standing row's own order.
 */
function standingRow(pt: Portrait): string {
  const { standing, seated, seat } = pt;

  if (!standing.length) {
    return "";
  }

  if (!seated.length) {
    const furniture = seat ? ` behind the ${seat}` : "";

    return [
      `Standing row${furniture}, from left to right:`,

      ...standing.map((p, i) => `- ${rowPosition(standing, i)}: ${img(p)}.`),
    ].join("\n");
  }

  const spots = standingSpots(standing, seated);

  const title =
    standing.length > 1
      ? "Back row — standing, from left to right:"
      : "Back row — standing:";

  return [
    title,

    ...standing.map((p, i) => `- ${img(p)}: ${describeSpot(spots[i])}.`),
  ].join("\n");
}

/**
 * Preserve the requested arrangement while allowing
 * small physical adjustments for face visibility.
 */
function groupPlacement(pt: Portrait): string {
  return section(
    "Subject placement",

    join(
      "\n\n",

      "Left and right are from the viewer's perspective.",

      seatedRow(pt),

      standingRow(pt),

      sentences(
        "Keep the assigned rows, relative positions, and left-to-right order, including intentional asymmetry.",

        pt.mixedRows &&
          "Keep the two rows close together with realistic physical depth.",

        pt.seated.length > 1 &&
          !pt.seat &&
          "Seat the subjects side by side on a shared seating surface.",

        "Keep every face fully visible. Resolve potential overlap through minor spacing or posture adjustments without changing the assigned arrangement or body proportions.",
      ),
    ),
  );
}

// ─── 4. Physical scale and anatomy ───────────────────────────

/**
 * References determine identity, not physical magnification.
 *
 * A person's head is scaled to their own supporting body.
 * Camera perspective applies to the whole person.
 *
 * Preserve the v4 head-to-body correction without repeating
 * it in identity, framing and photographic finish.
 */
function proportions(pt: Portrait): string {
  return section(
    "Body proportions and scale",

    sentences(
      "Ignore source-image crop, magnification, and selfie perspective when determining physical scale.",

      pt.solo
        ? "Keep the head naturally proportioned to the person's own neck, shoulders, and torso."
        : "Keep each head naturally proportioned to its own neck, shoulders, and torso.",

      pt.solo
        ? "Maintain natural, age-appropriate body proportions."
        : "Respect individual differences in height, build, shoulder width, and age-appropriate head-to-body proportions, especially for children.",

      pt.solo
        ? "Apply camera perspective to the entire body as a unit, without independently enlarging the face."
        : "Apply the same camera perspective to each person's entire body as a unit. Do not independently enlarge faces or equalize head sizes.",

      pt.solo
        ? "Treat the body as one coherent physical structure, without a compressed torso, a stretched neck, or artificially widened shoulders."
        : "Treat each person's body as one coherent physical structure, without compressed torsos, stretched necks, or artificially widened shoulders.",

      pt.mixedRows &&
        "Preserve the full natural length of partially hidden bodies rather than shortening torsos to fit the arrangement.",

      pt.solo
        ? "Maintain natural neck and shoulder alignment, with anatomically correct arms and hands."
        : "Keep visible necks, shoulders, arms, and hands anatomically coherent and connected to the correct person.",
    ),
  );
}

// ─── 5. Pose and expression ──────────────────────────────────

/**
 * Describe natural portrait posing and expression.
 *
 * Do not redefine position, identity or clothing here.
 */
function pose(pt: Portrait): string {
  const { solo, seated, mixedRows, standing } = pt;

  return section(
    "Pose and expression",

    sentences(
      solo
        ? "Have the subject look toward the camera with a warm, relaxed expression and a subtle natural smile."
        : "Have everyone look toward the camera with warm, relaxed expressions and subtle individual smiles.",

      "Use relaxed shoulders, natural head positions, and comfortable upright posture.",

      !solo &&
        "Use slight variations in body angle and natural shoulder overlap to create a connected family group.",

      seated.length === 1 &&
        "Have the seated subject rest their hands comfortably on their lap or beside them, with their weight naturally supported by the seat.",

      seated.length > 1 &&
        "Have seated subjects rest their hands comfortably on their laps or beside them, with their weight naturally supported by the seat.",

      mixedRows &&
        standing.length === 1 &&
        "Keep the standing subject upright rather than leaning over the seated row or lowering their head to match it.",

      mixedRows &&
        standing.length > 1 &&
        "Keep standing subjects upright rather than leaning over the seated row or lowering their heads to match it.",

      !solo &&
        "Allow gentle physical contact only where it feels natural and anatomically comfortable.",
    ),
  );
}

// ─── 6. Wardrobe and styling ─────────────────────────────────

/**
 * Wardrobe modes:
 *
 * preserve:
 *   Keep the original garments from each reference.
 *
 * replace:
 *   Replace the original garments with new outfits.
 *
 * adaptive:
 *   Retain suitable garments and replace unsuitable ones.
 *
 * Preserve mode intentionally ignores styling exclusions,
 * replacement rules and palette restrictions.
 */
function wardrobe(pt: Portrait): string {
  const {
    mode,
    dressCode,
    direction,
    palette = [],
    exclude = [],
  } = pt.wardrobe;

  // ─── Preserve original wardrobe ──────────────────────────

  if (mode === "preserve") {
    return section(
      "Wardrobe",

      sentences(
        pt.solo
          ? "Preserve the original clothing, colors, and visible garment details from Image 1."
          : "Preserve each person's original clothing, colors, and visible garment details from their own reference image.",

        "Complete cropped garment areas naturally, maintaining realistic fit, fabric texture, and folds.",
      ),
    );
  }

  // ─── Replace or adapt wardrobe ───────────────────────────

  const instruction =
    mode === "replace"
      ? pt.solo
        ? "Replace the original clothing with a new outfit styled for this portrait."
        : "Replace every person's original clothing with an individually styled outfit."
      : "Retain reference clothing only when it satisfies the styling requirements below. Replace unsuitable or incomplete outfits.";

  const resolvedDressCode = dressCode?.trim() || FALLBACK_DRESS_CODE;

  const resolvedDirection = direction?.trim() || "";

  const colors = palette.map((color) => color.trim()).filter(Boolean);

  const exclusions = exclude.map((item) => item.trim()).filter(Boolean);

  return section(
    "Wardrobe and styling",

    join(
      "\n",

      instruction,

      `Dress code: ${asSentence(resolvedDressCode)}`,

      resolvedDirection && asSentence(resolvedDirection),

      colors.length > 0 &&
        `Choose complementary colors from this palette: ${colors.join(", ")}.`,

      !pt.solo &&
        "Coordinate the outfits without dressing everyone identically.",

      "Use age-appropriate fits, realistic fabric texture, and natural folds.",

      "Omit incidental accessories and equipment unrelated to the portrait.",

      exclusions.length > 0 && `Exclude ${listJoin(exclusions)}.`,

      pt.solo
        ? "Changing clothing must not change the person's identity."
        : "Changing clothing must not change anyone's identity.",
    ),
  );
}

// ─── 7. Camera, setting and lighting ────────────────────────

/**
 * The preset owns the camera perspective, environment,
 * lighting design and visual style.
 *
 * Do not introduce a competing lens, camera angle,
 * lighting setup or environment.
 */
function scene(pt: Portrait): string {
  return section(
    "Camera, setting and lighting",

    pt.scenePrompt || FALLBACK_SCENE,
  );
}

// ─── 8. Composition and focus ────────────────────────────────

/**
 * Convert an optional aspect ratio into a composition
 * instruction.
 *
 * Examples:
 *
 * 4:3  → Horizontal landscape composition
 * 3:4  → Vertical portrait composition
 * 1:1  → Square composition
 * 16:9 → Horizontal landscape composition
 *
 * The provider request must use the corresponding output
 * dimensions. Prompt text alone does not enforce resolution.
 */
function aspectRatioInstruction(outputRatio?: string | null): string {
  if (!outputRatio?.trim()) {
    return "";
  }

  const match = outputRatio.trim().match(/^(\d+)\s*:\s*(\d+)$/);

  if (!match) {
    throw new Error("Зургийн харьцаа буруу байна.");
  }

  const width = Number(match[1]);
  const height = Number(match[2]);

  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error("Зургийн харьцаа буруу байна.");
  }

  const orientation =
    width > height
      ? "Horizontal landscape"
      : width < height
        ? "Vertical portrait"
        : "Square";

  return `${orientation} composition, ${width}:${height} aspect ratio.`;
}

/**
 * Determine framing from the actual arrangement.
 *
 * Mixed rows:
 *   Include seated laps through the highest head.
 *
 * Seated only:
 *   Include laps, hands and headroom.
 *
 * Standing behind furniture:
 *   Include the upper portion of the furniture.
 *
 * Standing without furniture:
 *   Use a three-quarter portrait.
 */
function framingInstruction(pt: Portrait): string {
  const { seated, mixedRows, solo, seat } = pt;

  if (mixedRows) {
    return seated.length === 1
      ? "Frame the group from the seated subject's lap and naturally resting hands to slightly above the highest head."
      : "Frame the group from the seated subjects' laps and naturally resting hands to slightly above the highest head.";
  }

  if (seated.length > 0) {
    return solo
      ? "Frame the portrait from the subject's lap and naturally resting hands to slightly above the head."
      : "Frame the group from the seated subjects' laps and naturally resting hands to slightly above the highest head.";
  }

  if (seat) {
    return `Include the upper portion of the ${seat} in the foreground with comfortable headroom.`;
  }

  return solo
    ? "Use a balanced three-quarter portrait with comfortable headroom."
    : "Use a balanced three-quarter group portrait with comfortable headroom.";
}

/**
 * Focus must cover every visible face.
 *
 * Explicitly account for both depth planes in a
 * mixed-row portrait.
 */
function focusInstruction(pt: Portrait): string {
  if (pt.solo) {
    return "Keep the face and both eyes sharply focused.";
  }

  if (pt.mixedRows) {
    return "Use sufficient depth of field to keep every person's face and eyes sharp across both the seated and standing rows.";
  }

  return "Keep every person's face and eyes sharply focused.";
}

/**
 * Frame the complete arrangement by adjusting camera
 * distance rather than altering the subjects' proportions.
 */
function composition(pt: Portrait): string {
  return section(
    "Composition and focus",

    sentences(
      aspectRatioInstruction(pt.outputRatio),

      framingInstruction(pt),

      pt.solo
        ? "Leave comfortable space around the shoulders."
        : "Leave comfortable margins around the outer shoulders.",

      pt.solo
        ? "Keep the subject visually prominent without excessive empty background."
        : "Keep the people visually prominent without excessive empty background.",

      "Adjust camera distance to fit the composition without distorting body proportions.",

      "Avoid cropping through visible hands, wrists, elbows, or other major joints.",

      focusInstruction(pt),

      "Allow only the background and nonessential decorative elements to fall gently out of focus.",
    ),
  );
}

// ─── 9. Photographic finish ──────────────────────────────────

/**
 * Integrate all subjects into one coherent photographic
 * environment.
 *
 * Preserve skin texture and age detail without introducing
 * beauty filters or synthetic compositing artifacts.
 */
function photographicFinish(pt: Portrait): string {
  const { solo, seated, seat } = pt;

  const supportingSurface = seat ? `the ${seat}` : "the seating surface";

  return section(
    "Photographic finish",

    sentences(
      "Maintain consistent light direction, exposure, color temperature, and realistic contact shadows throughout the scene.",

      !solo &&
        "Keep individual complexions distinct under the shared lighting.",

      seated.length > 0 &&
        `Show natural weight, clothing folds, and realistic contact with ${supportingSurface}.`,

      "Preserve natural pores, fine wrinkles, individual hair strands, and authentic skin texture.",

      "Avoid beauty filters, facial reshaping, artificial rejuvenation, excessive smoothing, and pasted-on appearances.",

      "No added text, logos, watermarks, borders, or collage elements.",
    ),
  );
}

// ─────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────

/**
 * Build a portrait generation request.
 *
 * The returned imageUrls array must be passed to the image
 * provider in exactly the returned order.
 *
 * Every Image N reference in the prompt is derived from that
 * final attachment order, independently of visual placement.
 *
 * Section order:
 *
 * 1. Output task
 * 2. Identity preservation
 * 3. Subject placement
 * 4. Body proportions and scale
 * 5. Pose and expression
 * 6. Wardrobe and styling
 * 7. Camera, setting and lighting
 * 8. Composition and focus
 * 9. Photographic finish
 */
export function buildGroupGeneration({
  layout,
  uploadUrls,
  scenePrompt,
  groupScene,
  outputRatio,
}: {
  layout: GroupLayout;
  uploadUrls: string[];
  scenePrompt: string;
  groupScene?: GroupScene | null;
  outputRatio?: string | null;
}): {
  imageUrls: string[];
  prompt: string;
} {
  // Resolve attachment order before generating any
  // Image N references.
  const { people, imageUrls } = resolveAttachments(layout, uploadUrls);

  // Build an immutable-per-request portrait context.
  const pt = portrait(
    people,
    scenePrompt,
    groupScene ?? LEGACY_SCENE,
    outputRatio,
  );

  // Assemble the final prompt in subject-first order.
  const prompt = join(
    "\n\n",

    // 1. Output type and exact subject count.
    task(pt),

    // 2. Reference identity.
    identity(pt),

    // 3. Person mapping and spatial arrangement.
    pt.solo ? soloPlacement(pt) : groupPlacement(pt),

    // 4. Physical scale and anatomy.
    proportions(pt),

    // 5. Posture and expression.
    pose(pt),

    // 6. Clothing and styling.
    wardrobe(pt),

    // 7. Preset camera, environment and lighting.
    scene(pt),

    // 8. Aspect ratio, framing and depth of field.
    composition(pt),

    // 9. Photographic integration and final detail.
    photographicFinish(pt),
  );

  return {
    imageUrls,
    prompt,
  };
}
