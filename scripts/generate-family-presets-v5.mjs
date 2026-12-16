import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ─────────────────────────────────────────────────────────────
// Family Presets v5 (docs/family-presets-v5.md)
// Content source for the 21 family presets used with
// src/lib/group-layout-prompt-v5.ts. Deterministic, offline.
//
// Usage:
//   node scripts/generate-family-presets-v5.mjs
//     [--out FILE]   full records (default docs/family-presets-v5/family-presets-v5.json)
//     [--base FILE]  presets exported from the DB: every field outside the
//                    seven refactored ones must match, or the run fails
//     [--sql FILE]   targeted UPDATE of the seven refactored fields; with
//                    --base the previous values go into its rollback block
//
// Only these fields are refactored in existing records:
//   internal_prompt, group_wardrobe, group_seat, example_output_prompt,
//   warnings_mn, description_mn, description_en
// ─────────────────────────────────────────────────────────────

const REFACTORED_FIELDS = [
  "internal_prompt",
  "group_wardrobe",
  "group_seat",
  "example_output_prompt",
  "warnings_mn",
  "description_mn",
  "description_en",
];

// Mirrors WARDROBE_LIMITS in src/lib/group-wardrobe.ts.
const WARDROBE_LIMITS = {
  dressCode: 300,
  direction: 2000,
  palette: 16,
  exclude: 32,
  paletteItem: 100,
  excludeItem: 150,
};

function argValue(name) {
  const i = process.argv.indexOf(name);
  if (i === -1) return null;
  const value = process.argv[i + 1];
  if (!value || value.startsWith("--")) throw new Error(`${name} needs a file path.`);
  return value;
}

// ─── Shared metadata ─────────────────────────────────────────

const BASE_URL =
  "https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev";

const DEFAULT_EXAMPLE_OUTPUT =
  `${BASE_URL}/e23d8d6c-6a58-465a-ae14-a28c46867994.png`;

const EXAMPLE_OUTPUTS = {
  "fam-002":
    `${BASE_URL}/8eeda434-fc16-4463-9bb0-49022f0aa345.webp`,

  "fam-013":
    `${BASE_URL}/89684895-746c-4b59-8983-325f7b7fbd72.webp`,

  "fam-016":
    `${BASE_URL}/d8abe31b-da6d-4384-abf2-97fed9d91589.webp`,
};

const EXAMPLE_INPUTS = [
  `${BASE_URL}/69dab438-73a7-4bd8-9e16-f6b5d06ba7ff.png`,
  `${BASE_URL}/2335292f-8441-4236-a0bf-5f83bbb8f8c9.png`,
  `${BASE_URL}/faf49e0c-71ac-442b-acdd-a3da96ae2354.png`,
];

const ACTIVE_PRESETS = new Set([
  "fam-001",
  "fam-002",
  "fam-013",
  "fam-016",
]);

const WARNINGS_MN = [
  "Нүүр царай тод, гэрэлтүүлэг сайтай зураг оруулна уу.",
  "Хүн бүрийн зургийг тусад нь оруулна уу.",
  "Арын орчин, хувцаслалт жишээ зургаас ялгаатай байж болно.",
  "AI-аар үүсгэсэн зураг бодит төрхтэй 100% ижил байх баталгаагүй.",
];

const COMMON_METADATA = {
  category_id: "cat-family",
  output_ratio: "4:3",
  steps: 1,
  price_mnt: 8900,
  eta_min: "1–2",
  options: null,
  required_uploads: null,
  ai_model: "gpt-image-2.6-sunburst",
  required_min: 2,
  required_max: 5,
  example_type: "single",
  example_before: null,
  public_discount_pct: 0,
};

// ─── Text helpers ────────────────────────────────────────────

function text(...parts) {
  return parts
    .filter(
      (part) =>
        typeof part === "string" &&
        part.trim().length > 0,
    )
    .map((part) =>
      part.trim().replace(/\s+/g, " "),
    )
    .join(" ");
}

function paragraphs(...parts) {
  return parts
    .filter(
      (part) =>
        typeof part === "string" &&
        part.trim().length > 0,
    )
    .map((part) => part.trim())
    .join("\n\n");
}

function unique(items) {
  return [...new Set(items)];
}

// ─── Wardrobe helpers ────────────────────────────────────────

const COMMON_EXCLUSIONS = [
  "baseball caps",
  "backpacks",
  "visible brand logos",
  "printed slogans",
];

const CASUAL_EXCLUSIONS = [
  ...COMMON_EXCLUSIONS,
  "sportswear",
  "graphic T-shirts",
  "neon colors",
];

const FORMAL_EXCLUSIONS = [
  ...COMMON_EXCLUSIONS,
  "sportswear",
  "casual T-shirts",
  "hoodies",
  "distressed denim",
  "excessive jewelry",
];

const DEEL_EXCLUSIONS = [
  ...COMMON_EXCLUSIONS,
  "Western casual clothing",
  "Western business suits",
  "sportswear",
  "oversized ceremonial headwear",
  "fantasy costumes",
  "non-Mongolian garment silhouettes",
];

const DEEL_CONSTRUCTION = text(
  "Dress each person in an authentic Mongolian deel with a structured high standing collar, asymmetrical overlapping front secured toward the wearer's right side, traditional cloth fastenings, and long sleeves.",
  "Use traditional waist sashes where appropriate and preserve the characteristic Mongolian tailoring.",
);

function wardrobe({
  dressCode,
  direction,
  palette,
  exclude,
}) {
  return {
    mode: "replace",
    exclude: unique(exclude),
    palette: unique(palette),
    direction,
    dressCode,
  };
}

// ─── Example subject helpers ─────────────────────────────────

/** "A 70-year-old", "An 11-year-old", "An 8-year-old". */
function aged(age) {
  const an = /^(8|11|18|8\d)$/.test(String(age));
  return `${an ? "An" : "A"} ${age}-year-old`;
}
//
// These descriptions are ONLY used for example_output_prompt.
//
// They are never injected into customer generation prompts.
// ─────────────────────────────────────────────────────────────

function grandfather(age, clothing) {
  return text(
    `${aged(age)} grandfather with short silver-gray hair, natural facial wrinkles, and a calm, dignified expression.`,
    `He wears ${clothing}.`,
  );
}

function grandmother(age, clothing) {
  return text(
    `${aged(age)} grandmother with neatly gathered gray hair, natural age lines, and a gentle expression.`,
    `She wears ${clothing}.`,
  );
}

function son(age, clothing) {
  return text(
    `${aged(age)} adult son with short black hair and a relaxed, friendly expression.`,
    `He wears ${clothing}.`,
  );
}

function daughter(age, clothing) {
  return text(
    `${aged(age)} adult daughter with naturally styled dark hair and a warm expression.`,
    `She wears ${clothing}.`,
  );
}

function grandson(age, clothing) {
  return text(
    `${aged(age)} grandson with neatly styled black hair, youthful features, and a cheerful expression.`,
    `He wears ${clothing}.`,
  );
}

function granddaughter(age, clothing) {
  return text(
    `${aged(age)} granddaughter with naturally styled dark hair, youthful features, and a cheerful expression.`,
    `She wears ${clothing}.`,
  );
}

function daughterInLaw(age, clothing) {
  return text(
    `${aged(age)} daughter-in-law with naturally styled dark hair and a gentle expression.`,
    `She wears ${clothing}.`,
  );
}

function sonInLaw(age, clothing) {
  return text(
    `${aged(age)} son-in-law with short black hair and a friendly expression.`,
    `He wears ${clothing}.`,
  );
}

// ─── Example layouts ─────────────────────────────────────────

function example3(
  grandfatherDescription,
  grandmotherDescription,
  centerDescription,
) {
  return {
    front: [
      grandfatherDescription,
      grandmotherDescription,
    ],

    back: [
      {
        position:
          "Center, behind the gap between the grandparents",
        person: centerDescription,
      },
    ],

    hasChild: false,
  };
}

function example4(
  grandfatherDescription,
  grandmotherDescription,
  leftDescription,
  rightDescription,
) {
  return {
    front: [
      grandfatherDescription,
      grandmotherDescription,
    ],

    back: [
      {
        position:
          "Left, behind the grandfather",
        person: leftDescription,
      },
      {
        position:
          "Right, behind the grandmother",
        person: rightDescription,
      },
    ],

    hasChild: false,
  };
}

function example5(
  grandfatherDescription,
  grandmotherDescription,
  leftDescription,
  centerDescription,
  rightDescription,
) {
  return {
    front: [
      grandfatherDescription,
      grandmotherDescription,
    ],

    back: [
      {
        position:
          "Left, behind the grandfather",
        person: leftDescription,
      },
      {
        position:
          "Center, behind the gap between the grandparents",
        person: centerDescription,
      },
      {
        position:
          "Right, behind the grandmother",
        person: rightDescription,
      },
    ],

    hasChild: true,
  };
}

// ─── Standalone example prompt builder ───────────────────────
//
// Generates original showcase images without customer
// references.
//
// This is intentionally separate from the production
// group-layout-prompt-v5.ts identity-preservation workflow.
//
// Scene and clothing requirements are shared with the preset
// to prevent the example and customer styles from drifting.
// ─────────────────────────────────────────────────────────────

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five"];

/** "Title:\nbody", or nothing when the body is empty — as in the v5 builder. */
function section(title, body) {
  return body.trim() ? `${title}:\n${body.trim()}` : "";
}

function buildExamplePrompt(preset) {
  const {
    example,
    group_seat,
    internal_prompt,
    traditionalDeel = false,
  } = preset;

  const count =
    example.front.length +
    example.back.length;

  const frontRow = [
    `Front row — seated side by side on the same ${group_seat}:`,
    `- Left: ${example.front[0]}`,
    `- Right: ${example.front[1]}`,
  ].join("\n");

  const backRow = [
    `Back row — standing behind the ${group_seat}:`,

    ...example.back.map(
      ({ position, person }) =>
        `- ${position}: ${person}`,
    ),
  ].join("\n");

  return paragraphs(
    text(
      `Create one photorealistic professional family portrait of exactly ${NUMBER_WORDS[count]} Mongolian family members.`,
      "Generate original, realistic individuals with distinct identities.",
      "Include no additional or duplicated people.",
    ),

    "Left and right are from the viewer's perspective.",

    frontRow,

    backRow,

    text(
      "Preserve the assigned rows and left-to-right order.",
      "Keep the family close together with every face fully visible.",
      "Use natural spacing and posture to resolve overlap.",
    ),

    section(
      "Appearance and expression",
      text(
        "Give each person distinctive facial characteristics, individual complexion, and age-appropriate skin texture.",
        "Preserve the grandparents' natural signs of aging.",
        "Allow subtle family resemblance without making different people look identical.",
        "Everyone looks toward the camera with relaxed shoulders and gentle, authentic smiles.",
      ),
    ),

    section(
      "Body proportions",
      text(
        "Keep each head naturally proportioned to its own neck, shoulders, and torso.",
        "Respect individual differences in height, build, and physical scale.",
        example.hasChild
          ? "Keep the child's height and head-to-body proportions appropriate for their age."
          : "",
        "Keep visible arms and hands anatomically correct, with natural resting positions.",
      ),
    ),

    traditionalDeel
      ? section("Traditional clothing construction", DEEL_CONSTRUCTION)
      : "",

    section("Camera, setting and lighting", internal_prompt),

    section(
      "Composition and focus",
      text(
        "Horizontal landscape composition, 4:3 aspect ratio.",
        "Frame the group from the grandparents' laps to slightly above the highest head, leaving comfortable margins around the outer shoulders.",
        "Keep every face and both eyes sharp across both rows.",
        "Allow the background to soften gently without losing its recognizable character.",
      ),
    ),

    section(
      "Photographic finish",
      text(
        "Render one coherent photograph with consistent perspective, lighting direction, exposure, and realistic contact shadows.",
        "Preserve natural skin texture, fine wrinkles, individual hair strands, and authentic fabric detail.",
        "Avoid facial reshaping, artificial rejuvenation, excessive smoothing, and cutout-like edges.",
        "No text, logos, watermarks, borders, or collage elements.",
      ),
    ),
  );
}

// ─────────────────────────────────────────────────────────────
// PRESET DEFINITIONS
// ─────────────────────────────────────────────────────────────

const DEFINITIONS = [

  // ───────────────────────────────────────────────────────────
  // 001 — FAMILY AT HOME
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-001",

    name_mn: "Гэр бүл",
    name_en: "Family at Home",

    description_mn:
      "Орчин үеийн тохилог гэрт, цонхоор тусах зөөлөн гэрэлд авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A warm family portrait in a comfortable modern home with soft natural window light.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level camera facing the group straight on with a natural 50mm full-frame-equivalent perspective.",
      "Set the portrait in a comfortable modern apartment with a warm beige upholstered sofa, off-white walls, natural wood furnishings, and light curtains.",
      "Add a small houseplant and understated decorative details near the edges of the room.",
      "Use broad window daylight from camera left with soft reflected fill from the opposite wall.",
      "Let the warmth come from the furnishings while maintaining neutral white balance, gentle shadows, and natural color reproduction.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Polished smart-casual clothing for a relaxed family portrait at home.",

      direction: text(
        "Choose cotton button-up shirts, fine knitted sweaters, understated cardigans, elegant casual blouses, and softly tailored trousers.",
        "Combine comfortable natural fabrics with deeper blue or muted green accents against the beige sofa.",
        "Favor relaxed everyday elegance rather than business attire.",
      ),

      palette: [
        "ivory",
        "warm cream",
        "soft navy",
        "light blue",
        "muted sage green",
        "warm beige",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "outdoor jackets",
        "sleepwear",
        "business uniforms",
      ],
    }),

    example: example4(
      grandfather(
        70,
        "a soft navy knitted cardigan over a light blue collared shirt",
      ),

      grandmother(
        67,
        "a cream knitted cardigan over an ivory blouse",
      ),

      son(
        41,
        "a light beige cotton button-up shirt",
      ),

      daughter(
        36,
        "a muted sage-green knitted sweater",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 002 — BRIGHT SCANDINAVIAN HOME
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-002",

    name_mn: "Цагаан интерьер",
    name_en: "Bright Scandinavian Home",

    description_mn:
      "Цэлгэр цагаан интерьер, байгалийн зөөлөн гэрэлтэй Скандинав хэв маягийн гэр бүлийн хөрөг.",

    description_en:
      "A bright family portrait in an airy Scandinavian apartment filled with soft daylight.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level camera facing the group straight on with a natural 50mm full-frame-equivalent perspective.",
      "Set the portrait in a spacious Scandinavian apartment with warm white walls, an ivory linen sofa, pale oak flooring, and tall windows dressed with sheer white curtains.",
      "Add a small touch of muted greenery near the edge of the room.",
      "Keep the interior airy and uncluttered.",
      "Use broad diffused daylight from camera left with gentle reflected fill from the white walls.",
      "Preserve highlight detail in the curtains and upholstery.",
      "Use neutral white balance, soft natural shadows, and a clean editorial color grade.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Scandinavian-inspired elevated casual clothing with clean silhouettes.",

      direction: text(
        "Choose linen shirts, fine cotton blouses, soft knitwear, lightweight cardigans, and minimalist dresses.",
        "Favor matte natural fabrics and subtle tonal contrast.",
        "Use oatmeal, muted blue, or sage accents to distinguish the clothing from the white walls and ivory sofa.",
      ),

      palette: [
        "soft ivory",
        "oatmeal",
        "warm white",
        "sand beige",
        "pale gray",
        "dusty blue",
        "muted sage",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "heavy jackets",
        "outdoor equipment",
        "busy patterns",
      ],
    }),

    example: example5(
      grandfather(
        72,
        "a light oatmeal knitted sweater over a crisp white shirt",
      ),

      grandmother(
        68,
        "an ivory cardigan over a pale beige blouse",
      ),

      son(
        42,
        "a white linen button-up shirt",
      ),

      grandson(
        12,
        "a soft beige crew-neck sweater",
      ),

      daughterInLaw(
        39,
        "a cream minimalist blouse with a natural linen texture",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 003 — WARM JAPANDI HOME
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-003",

    name_mn: "Дулаахан гэр",
    name_en: "Warm Japandi Home",

    description_mn:
      "Байгалийн модон хийц, шаргал өнгийн зөөлөн буйдантай дулаахан Жапанди интерьер дэх гэр бүлийн хөрөг.",

    description_en:
      "A cozy family portrait in a Japandi living room with natural wood and warm neutral textures.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level, straight-on camera with a 50mm full-frame-equivalent perspective.",
      "Create a welcoming Japandi living room with an oatmeal linen sofa, light oak wall panels, warm plaster walls, and understated handmade ceramics on a distant shelf.",
      "Place a softly illuminated floor lamp near one edge of the room.",
      "Use daylight diffused through linen curtains from camera right as the main light, balanced by gentle fill from camera left.",
      "Keep the lamp as a subtle background accent.",
      "Render warm wood and earthy neutrals with soft tonal transitions and neutral daylight white balance.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Relaxed, refined Japandi-inspired clothing in warm earthy tones.",

      direction: text(
        "Choose cashmere-style knitwear, textured cardigans, relaxed linen shirts, cotton blouses, and softly tailored separates.",
        "Combine tactile fabrics with chocolate brown, camel, or muted olive accents to create separation from the oatmeal upholstery and oak interior.",
      ),

      palette: [
        "warm cream",
        "camel",
        "oatmeal",
        "chocolate brown",
        "mushroom taupe",
        "muted olive",
        "soft beige",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "technical jackets",
        "shiny synthetic fabrics",
        "high-contrast patterns",
      ],
    }),

    example: example3(
      grandfather(
        71,
        "a chocolate-brown knitted cardigan over a light beige shirt",
      ),

      grandmother(
        68,
        "a soft camel-colored cashmere sweater",
      ),

      daughter(
        38,
        "a relaxed cream linen blouse with understated tailoring",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 004 — LUXURY LIVING ROOM
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-004",

    name_mn: "Тансаг зочны өрөө",
    name_en: "Luxury Living Room",

    description_mn:
      "Тансаг зочны өрөө, гоёмсог интерьер, эрхэмсэг хувцаслалттай гэр бүлийн ёслолын хөрөг.",

    description_en:
      "An elegant formal family portrait in a contemporary luxury living room.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level, straight-on camera with a 55mm full-frame-equivalent perspective.",
      "Set the portrait in a spacious contemporary luxury apartment with a pale taupe upholstered sofa, cream stone wall panels, brushed brass accents, and full-height champagne curtains.",
      "Place a contemporary pendant light and subtle architectural lighting in the distant background.",
      "Use large diffused window light from camera left with controlled frontal fill.",
      "Keep metallic reflections understated and prevent warm decorative lighting from producing a yellow cast.",
      "Use restrained contrast and refined architectural detail for a luxury lifestyle editorial finish.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Refined formal occasion clothing with contemporary luxury tailoring.",

      direction: text(
        "Choose tailored suits, structured blazers, crisp dress shirts, elegant formal dresses, refined blouses, and polished separates.",
        "Use fine wool, silk, crepe, and restrained satin finishes.",
        "Balance dark tailoring with lighter champagne and ivory garments.",
        "Use minimal jewelry and avoid a corporate uniform appearance.",
      ),

      palette: [
        "deep navy",
        "charcoal gray",
        "champagne",
        "ivory",
        "warm taupe",
        "soft cream",
        "classic white",
        "muted gold",
      ],

      exclude: [
        ...FORMAL_EXCLUSIONS,
        "windbreakers",
        "wedding gowns",
        "theatrical evening costumes",
      ],
    }),

    example: example4(
      grandfather(
        73,
        "a tailored charcoal-gray suit with a crisp white dress shirt",
      ),

      grandmother(
        69,
        "a champagne-colored formal dress with small pearl earrings",
      ),

      son(
        43,
        "a modern navy suit with a pale dress shirt",
      ),

      daughter(
        37,
        "an ivory formal dress with minimal jewelry",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 005 — WILDFLOWER VALLEY
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-005",

    name_mn: "Цэцэгт хөндий",
    name_en: "Wildflower Valley",

    description_mn:
      "Өнгө өнгийн хээрийн цэцэгс дэлгэрсэн ногоон хөндийд, нарны алтан туяанд авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A sunlit summer family portrait surrounded by delicate wildflowers and rolling green hills.",

    group_seat: "weathered wooden bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a 65mm full-frame-equivalent perspective and gentle background compression.",
      "Set the portrait in a spacious summer valley with rolling green hills and distant blue mountains softened by atmospheric haze.",
      "Place a simple weathered wooden bench naturally among the meadow grasses.",
      "Concentrate delicate pink, ivory, butter-yellow, and lavender wildflowers along the lower foreground and outer edges, leaving the central portrait area unobstructed.",
      "Use late-afternoon sunlight from behind and slightly to camera right, with broad open-sky fill from the front.",
      "Create a subtle golden rim along hair and shoulders without strong flare.",
      "Render natural greens, restrained pastel colors, and smooth highlight transitions.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Light, elegant summer countryside clothing in soft natural colors.",

      direction: text(
        "Choose breathable linen shirts, lightweight cotton blouses, flowing summer dresses, relaxed trousers, and thin cardigans.",
        "Favor solid colors and softly draping natural fabrics.",
        "Use delicate pastel accents that complement the meadow without competing with the flowers.",
      ),

      palette: [
        "warm ivory",
        "light beige",
        "pale lavender",
        "muted blush pink",
        "soft butter yellow",
        "dusty blue",
        "light sage green",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "hiking equipment",
        "heavy outerwear",
        "winter clothing",
        "busy floral prints",
      ],
    }),

    example: example5(
      grandfather(
        69,
        "a light beige linen jacket over an ivory shirt",
      ),

      grandmother(
        66,
        "a lavender summer dress with a lightweight cream cardigan",
      ),

      daughter(
        38,
        "a flowing pale blush-pink summer dress",
      ),

      granddaughter(
        11,
        "a pastel yellow cotton summer dress",
      ),

      sonInLaw(
        40,
        "a light blue linen button-up shirt",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 006 — ENDLESS MONGOLIAN STEPPE
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-006",

    name_mn: "Монголын тал нутаг",
    name_en: "Endless Mongolian Steppe",

    description_mn:
      "Уудам хөх тэнгэр, ногоон тал нутаг, алсын уулсын наана үндэсний дээлтэй авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A traditional Mongolian family portrait in elegant deels against the vast summer steppe.",

    group_seat: "simple wooden bench",

    traditionalDeel: true,

    internal_prompt: text(
      "Use a level, straight-on camera with a natural 55mm full-frame-equivalent perspective.",
      "Set the portrait on the Mongolian summer steppe with expansive green grasslands, gently rolling hills, and distant blue-gray mountain ridges beneath a clear blue sky with scattered white clouds.",
      "Place a simple matte wooden bench on level grass.",
      "Use subtle variations in the grass and distant atmospheric haze to convey the scale of the landscape.",
      "Keep the horizon from intersecting the faces.",
      "Use soft afternoon sunlight from camera left with broad skylight fill.",
      "Preserve natural grass colors and control green reflected light on the subjects.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Authentic traditional Mongolian summer deels.",

      direction: text(
        DEEL_CONSTRUCTION,
        "Choose breathable summer-weight woven fabrics with restrained decorative trim.",
        "Use distinct traditional colors and understated contrasting sashes.",
        "Favor practical traditional elegance over ceremonial costume styling.",
      ),

      palette: [
        "deep traditional blue",
        "burgundy",
        "forest green",
        "sky blue",
        "muted gold",
        "warm ivory",
        "dark navy",
      ],

      exclude: [
        ...DEEL_EXCLUSIONS,
        "heavy winter deels",
        "excessive metallic decoration",
        "theatrical armor",
      ],
    }),

    example: example4(
      grandfather(
        74,
        "a dark blue Mongolian deel with a muted golden sash",
      ),

      grandmother(
        70,
        "a deep burgundy Mongolian deel with delicate woven trim",
      ),

      son(
        45,
        "a forest-green Mongolian deel with a dark sash",
      ),

      daughter(
        39,
        "a sky-blue Mongolian deel with understated silver trim",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 007 — KHANGAI MOUNTAIN RETREAT
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-007",

    name_mn: "Хангайн уулс",
    name_en: "Khangai Mountain Retreat",

    description_mn:
      "Хангайн ногоон уулс, шинэсний ой, алсын горхитой үзэсгэлэнт байгаль дундах гэр бүлийн хөрөг.",

    description_en:
      "A scenic summer family portrait among the green mountain valleys and larch forests of the Mongolian Khangai.",

    group_seat: "natural timber bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a 70mm full-frame-equivalent perspective.",
      "Set the portrait at the edge of a summer meadow in Mongolia's Khangai Mountains.",
      "Include layered green slopes, patches of Siberian larch forest, a distant winding stream, and softly hazed mountain peaks.",
      "Place a broad natural timber bench on firm meadow grass.",
      "Use open-shade daylight from the unobstructed sky with a subtle warm highlight from behind the trees.",
      "Maintain distinct layers between the meadow, forest, and mountains.",
      "Render rich natural greens with balanced highlights and minimal green color spill.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Polished outdoor smart-casual clothing for a cool summer mountain outing.",

      direction: text(
        "Choose lightweight outdoor jackets, cotton overshirts, fine knitted layers, casual collared shirts, and understated cardigans.",
        "Use practical silhouettes with natural-looking matte finishes.",
        "Balance earthy outerwear with cream, stone, and muted blue layers against the green landscape.",
      ),

      palette: [
        "dark olive",
        "natural brown",
        "warm beige",
        "soft cream",
        "muted blue",
        "forest green",
        "stone gray",
      ],

      exclude: [
        ...COMMON_EXCLUSIONS,
        "hiking harnesses",
        "visible equipment straps",
        "high-visibility workwear",
        "bulky expedition clothing",
        "winter parkas",
        "neon sportswear",
      ],
    }),

    example: example5(
      grandfather(
        70,
        "a dark olive outdoor jacket over a beige sweater",
      ),

      grandmother(
        67,
        "a cream knitted cardigan with a muted earthy scarf",
      ),

      son(
        41,
        "a natural brown casual jacket over a light cotton shirt",
      ),

      grandson(
        13,
        "a plain muted blue sweatshirt",
      ),

      daughterInLaw(
        38,
        "a light beige outdoor jacket over a natural cotton top",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 008 — KHUVSGUL LAKESIDE
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-008",

    name_mn: "Хөвсгөлийн эрэг",
    name_en: "Khuvsgul Lakeside",

    description_mn:
      "Хөвсгөл нуурын тунгалаг цэнхэр ус, ой модоор бүрхэгдсэн уулсын дэргэдэх зуны гэр бүлийн хөрөг.",

    description_en:
      "A refreshing summer family portrait beside the clear blue waters of Lake Khuvsgul.",

    group_seat: "wooden lakeside bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a natural 60mm full-frame-equivalent perspective.",
      "Set the portrait on the dry grassy shore of Lake Khuvsgul in northern Mongolia.",
      "Place a simple wooden lakeside bench above the waterline.",
      "Show clear turquoise shallows transitioning into deep blue water, with forested mountain slopes and a pale summer sky in the distance.",
      "Frame the outer background with a few larch branches.",
      "Use bright diffused daylight from camera left with gentle reflected fill from the lake.",
      "Control water glare and cool color spill while preserving the fresh blue palette of the landscape.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Relaxed, polished summer clothing for a cool lakeside setting.",

      direction: text(
        "Choose linen button-up shirts, cotton blouses, simple summer dresses, relaxed trousers, and lightweight cardigans.",
        "Use subtle marine-inspired colors with warm neutral layers to create separation from the blue water.",
        "Keep the styling suitable for a countryside trip rather than beachwear.",
      ),

      palette: [
        "pale blue",
        "warm white",
        "soft turquoise",
        "light cream",
        "muted navy",
        "sand beige",
        "soft gray",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "life jackets",
        "swimwear",
        "heavy winter clothing",
        "novelty nautical costumes",
      ],
    }),

    example: example3(
      grandfather(
        68,
        "a pale blue button-up shirt with a lightweight navy cardigan",
      ),

      grandmother(
        65,
        "a white summer blouse with a soft turquoise cardigan",
      ),

      son(
        37,
        "a light cream linen shirt with an open collar",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 009 — GOBI GOLDEN SUNSET
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-009",

    name_mn: "Говийн нар жаргалт",
    name_en: "Gobi Golden Sunset",

    description_mn:
      "Говийн алтан шаргал манхан, нар жаргах үеийн дулаан туяанд үндэсний дээлтэй авахуулсан мэт уран сайхны хөрөг.",

    description_en:
      "A cinematic family portrait in traditional Mongolian deels among golden Gobi sand dunes at sunset.",

    group_seat: "low wooden bench",

    traditionalDeel: true,

    internal_prompt: text(
      "Use a level, straight-on camera with a 75mm full-frame-equivalent perspective.",
      "Set the portrait among the sweeping sand dunes of the Mongolian Gobi during the final hour before sunset.",
      "Place a low sandy-brown wooden bench firmly on a flat patch of sand.",
      "Include layered dune ridges, delicate wind-shaped textures, and distant rocky mountains fading into warm atmospheric haze.",
      "Position the low sun behind the group and outside the frame for a subtle golden rim light.",
      "Use broad neutral frontal fill to balance the backlight.",
      "Preserve sand and sky detail with restrained amber highlights, earthy shadows, and natural cinematic contrast.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Elegant traditional Mongolian deels in warm desert-inspired earth tones.",

      direction: text(
        DEEL_CONSTRUCTION,
        "Choose natural woven fabrics, subtle embroidery, and restrained decorative borders.",
        "Combine deep brown and terracotta with lighter ivory or sand-colored garments.",
        "Use darker sashes and contrasting trim to maintain separation from the golden dunes.",
      ),

      palette: [
        "deep brown",
        "muted terracotta",
        "warm ivory",
        "sand beige",
        "burnt copper",
        "muted gold",
        "dark chocolate",
      ],

      exclude: [
        ...DEEL_EXCLUSIONS,
        "fantasy desert clothing",
        "excessive gold decoration",
        "neon colors",
      ],
    }),

    example: example4(
      grandfather(
        72,
        "a deep brown Mongolian deel with a warm golden sash",
      ),

      grandmother(
        69,
        "a muted terracotta Mongolian deel with delicate traditional trim",
      ),

      son(
        43,
        "a sand-colored Mongolian deel with a dark brown sash",
      ),

      daughter(
        38,
        "an ivory Mongolian deel with subtle copper-colored embroidery",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 010 — SUNLIGHT THROUGH THE TOONO
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-010",

    name_mn: "Тооноор тусах наран",
    name_en: "Sunlight Through the Toono",

    description_mn:
      "Монгол гэрийн хойморт, тооноор тусах нарны зөөлөн туяанд үндэсний дээлтэй авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A traditional family portrait in the khoimor of a Mongolian ger with sunlight entering through the toono.",

    group_seat: "painted wooden bench",

    traditionalDeel: true,

    internal_prompt: text(
      "Use a level camera facing the northern honor area, the khoimor, from the entrance side of a spacious Mongolian ger.",
      "Use a natural 40mm full-frame-equivalent perspective with minimal edge distortion.",
      "Include a traditional painted wooden bench, orange-red wooden furniture, restrained Mongolian geometric ornaments, and white felt lining.",
      "Show radiating painted uni roof poles and a glimpse of the circular toono roof crown where the framing permits.",
      "Let a diagonal shaft of sunlight from the toono fall across a nearby wall or section of wooden floor, away from the faces.",
      "Use broad daylight reflected from the felt lining as the main portrait illumination.",
      "Preserve the circular architecture and handcrafted woodwork without excessive decoration.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Authentic Mongolian celebration deels for a traditional family portrait in the khoimor.",

      direction: text(
        DEEL_CONSTRUCTION,
        "Choose elegant woven fabrics with subtle traditional motifs and restrained borders.",
        "Balance deeper jewel tones with lighter blue and golden-beige garments.",
        "Maintain visual separation from the orange-red painted furniture.",
      ),

      palette: [
        "deep navy",
        "rich burgundy",
        "dark teal",
        "soft sky blue",
        "golden beige",
        "muted traditional gold",
        "warm ivory",
      ],

      exclude: [
        ...DEEL_EXCLUSIONS,
        "excessively ornate theatrical garments",
        "heavy metallic embellishments",
      ],
    }),

    example: example5(
      grandfather(
        72,
        "a deep navy Mongolian deel with subtle woven patterns and a muted golden sash",
      ),

      grandmother(
        68,
        "a burgundy Mongolian deel with restrained traditional gold trim",
      ),

      son(
        42,
        "a dark teal Mongolian deel with a simple sash",
      ),

      grandson(
        12,
        "a properly fitted light blue Mongolian deel",
      ),

      daughterInLaw(
        39,
        "a soft golden-beige Mongolian deel",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 011 — WHITE FELT GER
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-011",

    name_mn: "Цагаан эсгий гэр",
    name_en: "White Felt Ger",

    description_mn:
      "Цагаан эсгий, байгалийн модон хийц, тооноос тусах зөөлөн гэрэлтэй монгол гэр дэх үндэсний хөрөг.",

    description_en:
      "A bright traditional family portrait in a Mongolian ger with white felt, natural wood, and diffused daylight.",

    group_seat: "natural wooden bench",

    traditionalDeel: true,

    internal_prompt: text(
      "Use a level, straight-on camera with a natural 40mm full-frame-equivalent perspective.",
      "Create a spacious Mongolian ger interior with ivory felt lining, pale wooden lattice walls, and honey-colored roof poles radiating toward the central toono.",
      "Use a natural wooden bench with a plain cream wool seat covering.",
      "Add subtle woven textile details near the edges of the interior.",
      "Use diffused overhead daylight from the toono, reflected from the white felt and balanced by gentle frontal daylight from the entrance.",
      "Retain texture in the bright felt and definition in the natural wood grain.",
      "Keep the overall palette light and neutral.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Light, understated contemporary Mongolian deels with traditional construction.",

      direction: text(
        DEEL_CONSTRUCTION,
        "Choose light woven fabrics, minimalist embroidery, and fine decorative trim.",
        "Introduce soft gray, muted blue, and taupe alongside ivory to maintain separation from the white felt interior.",
        "Use restrained contrasting sashes and subtle tonal variation.",
      ),

      palette: [
        "light stone gray",
        "warm ivory",
        "soft cream",
        "pale champagne",
        "muted blue",
        "warm taupe",
        "subtle pale gold",
      ],

      exclude: [
        ...DEEL_EXCLUSIONS,
        "heavy theatrical embroidery",
        "bright neon colors",
        "highly reflective fabrics",
      ],
    }),

    example: example3(
      grandfather(
        70,
        "a light stone-gray Mongolian deel with a muted blue sash",
      ),

      grandmother(
        66,
        "an ivory Mongolian deel with subtle pale golden detailing",
      ),

      daughter(
        36,
        "a contemporary cream Mongolian deel with delicate minimalist embroidery",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 012 — GOLDEN HERITAGE GER
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-012",

    name_mn: "Алтан хээтэй хоймор",
    name_en: "Golden Heritage Ger",

    description_mn:
      "Уламжлалт хээ угалз, алтан чимэглэлтэй модон тавилга бүхий монгол гэрийн хойморт торгон дээлтэй авахуулсан мэт ёслолын хөрөг.",

    description_en:
      "A distinguished heritage portrait in traditional silk deels inside an elegantly decorated Mongolian ger.",

    group_seat: "ornately painted wooden bench",

    traditionalDeel: true,

    internal_prompt: text(
      "Use a level camera facing the khoimor of a traditional Mongolian ger with a 45mm full-frame-equivalent perspective.",
      "Include an ornately painted wooden bench, deep vermilion furniture, a traditional storage chest, burgundy woven textiles, and white felt walls.",
      "Use restrained gold detailing and authentic repeating Mongolian geometric motifs on handcrafted woodwork.",
      "Keep the area immediately behind the faces visually quiet.",
      "Let a narrow beam of afternoon sunlight from the toono illuminate part of the painted furniture.",
      "Use soft frontal daylight and reflected fill as the main illumination.",
      "Control red color spill and metallic highlights while preserving rich traditional colors.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Premium traditional Mongolian silk deels for a formal heritage portrait.",

      direction: text(
        DEEL_CONSTRUCTION,
        "Use fine silk or subtly woven brocade with restrained traditional motifs and delicate gold embroidery.",
        "Favor rich blue, emerald, and teal tones against the vermilion interior.",
        "Keep metallic accents controlled and the tailoring dignified rather than theatrical.",
      ),

      palette: [
        "royal blue",
        "dark burgundy",
        "deep emerald",
        "rich teal",
        "dark sapphire",
        "antique gold",
        "warm champagne",
      ],

      exclude: [
        ...DEEL_EXCLUSIONS,
        "fantasy royalty costumes",
        "excessive metallic decoration",
        "exaggerated jewelry",
      ],
    }),

    example: example4(
      grandfather(
        74,
        "a royal-blue silk Mongolian deel with a golden sash and restrained woven motifs",
      ),

      grandmother(
        71,
        "a dark burgundy silk Mongolian deel with delicate traditional gold embroidery",
      ),

      son(
        45,
        "a dark emerald-green Mongolian deel with a matching sash",
      ),

      daughter(
        40,
        "a deep teal silk Mongolian deel with refined traditional trim",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 013 — PURE WHITE STUDIO
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-013",

    name_mn: "Цагаан студи",
    name_en: "Pure White Studio",

    description_mn:
      "Цагаан дэвсгэр, зөөлөн жигд гэрэлтүүлэг, цэгцтэй хувцаслалт бүхий мэргэжлийн студийн гэр бүлийн хөрөг.",

    description_en:
      "A polished professional family portrait with a seamless white studio background and soft high-key lighting.",

    group_seat: "white upholstered bench",

    internal_prompt: text(
      "Use a level, straight-on studio camera with a 70mm full-frame-equivalent perspective.",
      "Create a seamless white cyclorama studio with a minimalist white upholstered bench and a smooth matte floor.",
      "Use a large diffused octabox slightly above eye level from camera left, balanced by broad soft fill from camera right.",
      "Light the white background separately for a clean high-key appearance.",
      "Preserve the outlines of light garments and hair by controlling exposure and background spill.",
      "Maintain gentle dimensional shadows, neutral white balance, and clean commercial portrait colors.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Refined contemporary semi-formal clothing for a professional white studio portrait.",

      direction: text(
        "Choose crisp Oxford shirts, tailored button-up shirts, fine-gauge knitwear, understated blazers, elegant blouses, softly structured dresses, and tailored trousers.",
        "Combine light garments with medium and darker tones such as navy, taupe, or charcoal.",
        "Maintain clear separation from the white backdrop and upholstered bench.",
        "Keep the styling polished without appearing corporate or excessively formal.",
      ),

      palette: [
        "soft ivory",
        "warm beige",
        "light taupe",
        "muted powder blue",
        "deep navy",
        "soft charcoal",
        "pale gray",
        "clean white",
      ],

      exclude: [
        ...FORMAL_EXCLUSIONS,
        "shoulder bags",
        "outdoor jackets",
        "windbreakers",
        "athletic jerseys",
        "graphic clothing",
        "busy high-contrast patterns",
        "neon colors",
        "black-tie clothing",
        "wedding gowns",
      ],
    }),

    example: example5(
      grandfather(
        69,
        "a light blue collared shirt with a pale gray knitted cardigan",
      ),

      grandmother(
        66,
        "a white blouse with a light cream cardigan",
      ),

      daughter(
        37,
        "a minimalist ivory studio portrait dress",
      ),

      granddaughter(
        11,
        "a pale blue cotton dress",
      ),

      sonInLaw(
        40,
        "a crisp white button-up shirt with understated tailoring",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 014 — CLASSIC FINE ART PORTRAIT
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-014",

    name_mn: "Сонгодог хөрөг",
    name_en: "Classic Fine Art Portrait",

    description_mn:
      "Бараан саарал дэвсгэр, уран нарийн гэрэл сүүдэр, сонгодог ёслолын хувцаслалттай гэр бүлийн хөрөг.",

    description_en:
      "A timeless formal family portrait with a charcoal canvas backdrop and sculpted studio lighting.",

    group_seat: "dark upholstered bench",

    internal_prompt: text(
      "Use a level, straight-on studio camera with an 85mm full-frame-equivalent perspective.",
      "Create a fine-art photography studio with a hand-painted charcoal-gray canvas backdrop featuring subtle tonal variation and a dark upholstered bench.",
      "Position an oversized octabox approximately 35 degrees to camera left and slightly above eye level.",
      "Use restrained frontal fill to preserve detail in the eye sockets and shadow side of the faces.",
      "Add a subtle rear strip light to separate dark hair and clothing from the background.",
      "Maintain rich shadow detail, smooth tonal transitions, and the appearance of a classic photographic print rather than a painting.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Timeless formal clothing for a classic fine-art family portrait.",

      direction: text(
        "Choose tailored dark suits, crisp dress shirts, restrained ties, formal dresses, refined blouses, and structured separates.",
        "Use fine wool, matte silk, velvet, and subtle woven textures.",
        "Combine dark jewel tones with lighter shirt collars or understated accessories to separate garments from the charcoal backdrop.",
      ),

      palette: [
        "charcoal gray",
        "deep navy",
        "dark burgundy",
        "deep emerald green",
        "soft ivory",
        "classic white",
        "midnight blue",
      ],

      exclude: [
        ...FORMAL_EXCLUSIONS,
        "outdoor clothing",
        "bright novelty clothing",
        "theatrical costumes",
        "highly reflective fabrics",
      ],
    }),

    example: example4(
      grandfather(
        73,
        "a charcoal tailored suit with a white shirt and restrained dark tie",
      ),

      grandmother(
        69,
        "a deep burgundy velvet formal dress with small pearl earrings",
      ),

      son(
        44,
        "a dark navy tailored suit with a white dress shirt",
      ),

      daughter(
        39,
        "a dark emerald-green formal dress with minimal jewelry",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 015 — TIMELESS BEIGE STUDIO
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-015",

    name_mn: "Зөөлөн бор студи",
    name_en: "Timeless Beige Studio",

    description_mn:
      "Зөөлөн бор, шаргал өнгийн дэвсгэр, минимал засалтай дулаахан студийн гэр бүлийн хөрөг.",

    description_en:
      "A refined family studio portrait with warm beige tones, subtle textures, and soft directional lighting.",

    group_seat: "beige upholstered bench",

    internal_prompt: text(
      "Use a level, straight-on studio camera with a 75mm full-frame-equivalent perspective.",
      "Create a minimalist studio with a softly textured warm taupe backdrop, a matte beige floor, and a low-profile oatmeal-beige upholstered bench.",
      "Introduce a subtle tonal gradient across the backdrop with slightly brighter illumination toward the center.",
      "Use a very large diffused key light from camera right and reflected fill from camera left.",
      "Maintain soft dimensional shadows and natural catchlights.",
      "Use neutral white balance so the warm background remains distinct from the subjects.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Softly tailored semi-formal clothing in warm neutral tones.",

      direction: text(
        "Choose understated blazers, collared shirts, cashmere-style cardigans, fine blouses, softly structured dresses, and tailored trousers.",
        "Favor matte fabrics with subtle texture.",
        "Balance lighter cream garments with caramel, mushroom brown, and deep cocoa tones to prevent clothing from blending into the beige set.",
      ),

      palette: [
        "warm taupe",
        "light cream",
        "caramel",
        "champagne beige",
        "soft ivory",
        "mushroom brown",
        "deep cocoa",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "windbreakers",
        "casual T-shirts",
        "hoodies",
        "overly shiny synthetic clothing",
      ],
    }),

    example: example3(
      grandfather(
        71,
        "a warm taupe blazer over a light cream shirt",
      ),

      grandmother(
        67,
        "a caramel-colored cashmere cardigan over an ivory blouse",
      ),

      daughter(
        38,
        "a minimalist champagne-beige dress with a natural fabric texture",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 016 — MODERN PASTEL STUDIO
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-016",

    name_mn: "Пастель студи",
    name_en: "Modern Pastel Studio",

    description_mn:
      "Зөөлөн пастель өнгө, нуман хэлбэрийн чимэглэл бүхий орчин үеийн загварлаг студийн гэр бүлийн хөрөг.",

    description_en:
      "A contemporary editorial family portrait with muted pastel colors and minimalist architectural shapes.",

    group_seat: "cream upholstered bench",

    internal_prompt: text(
      "Use a level, straight-on studio camera with a 60mm full-frame-equivalent perspective.",
      "Create a contemporary editorial studio with a muted sage-green backdrop, a pale cream architectural arch, a matte warm-white floor, and a minimalist cream upholstered bench.",
      "Position the arch toward one side so its edges do not intersect the subjects' heads.",
      "Use an oversized diffused key light from camera left with a broad white reflector on camera right.",
      "Light the background separately with a gentle wash to reveal the architectural shape.",
      "Maintain muted pastel colors, soft directional shadows, and a clean modern editorial finish.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Contemporary editorial clothing with softly coordinated pastel accents.",

      direction: text(
        "Choose softly tailored blazers, clean cotton shirts, minimalist blouses, pastel dresses, tailored trousers, and lightweight knitwear.",
        "Balance subtle color accents with neutral garments.",
        "Use slightly deeper or lighter tones where needed to separate clothing from the sage backdrop and cream architecture.",
      ),

      palette: [
        "soft ivory",
        "dusty rose",
        "pale blue",
        "light gray",
        "muted sage green",
        "soft cream",
        "warm taupe",
        "subtle lavender",
        "clean white",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "technical jackets",
        "hoodies",
        "busy patterns",
        "exaggerated fashion costumes",
      ],
    }),

    example: example5(
      grandfather(
        68,
        "a light gray blazer over a white cotton shirt",
      ),

      grandmother(
        65,
        "a dusty-rose blouse with elegant understated tailoring",
      ),

      son(
        39,
        "a pale blue casual button-up shirt",
      ),

      granddaughter(
        10,
        "a cream and pastel pink cotton dress",
      ),

      daughterInLaw(
        36,
        "a refined muted sage-green dress with subtle tonal contrast against the backdrop",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 017 — GOLDEN BIRCH FOREST
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-017",

    name_mn: "Намрын хусан ой",
    name_en: "Golden Birch Forest",

    description_mn:
      "Алтан шаргал навчис, намрын нарны зөөлөн туяа бүхий хусан ойд авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A warm autumn family portrait among golden birch trees in softly filtered afternoon sunlight.",

    group_seat: "rustic wooden bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a 75mm full-frame-equivalent perspective.",
      "Set the portrait in a Mongolian birch grove during peak autumn with white trunks, golden-yellow foliage, and a natural carpet of fallen leaves.",
      "Place a rustic warm-brown wooden bench in an open part of the grove.",
      "Keep prominent tree trunks clear of the outlines of the heads.",
      "Let low afternoon sunlight filter through the distant foliage and create subtle golden edge highlights.",
      "Use even open-shade daylight on the group rather than patchy direct sunlight.",
      "Preserve natural autumn colors with restrained warmth and soft atmospheric depth.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Coordinated autumn smart-casual layers for a cool woodland afternoon.",

      direction: text(
        "Choose fitted wool jackets, autumn coats, textured sweaters, warm cardigans, and softly wrapped scarves.",
        "Use seasonal layering with realistic garment thickness.",
        "Combine camel and rust tones with navy, burgundy, or dark olive to contrast with the golden foliage.",
        "Keep scarves below the chin.",
      ),

      palette: [
        "camel",
        "rust brown",
        "dark chocolate",
        "muted burgundy",
        "deep navy",
        "warm cream",
        "soft beige",
        "dark olive",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "summer beachwear",
        "sleeveless summer outfits",
        "bulky ski clothing",
        "technical expedition gear",
      ],
    }),

    example: example4(
      grandfather(
        72,
        "a dark brown wool jacket over a warm knitted sweater",
      ),

      grandmother(
        68,
        "a camel autumn coat with a muted burgundy scarf",
      ),

      son(
        41,
        "a navy wool jacket over a cream sweater",
      ),

      daughter(
        37,
        "a rust-colored autumn coat with a light beige scarf",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 018 — WINTER WONDERLAND
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-018",

    name_mn: "Цаст өвөл",
    name_en: "Winter Wonderland",

    description_mn:
      "Цасан бүрхүүлтэй шилмүүст ой, өвлийн зөөлөн гэрэлд дулаан хувцастай авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A peaceful winter family portrait in warm seasonal clothing surrounded by snow-covered evergreens.",

    group_seat: "wooden bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a natural 70mm full-frame-equivalent perspective.",
      "Set the portrait in a quiet winter forest clearing surrounded by snow-covered evergreen trees and layered woodland.",
      "Use a sturdy wooden bench with a clean dry seating surface and a light dusting of snow along its outer edges.",
      "Include a few subtle snowflakes in the distant background only.",
      "Use soft overcast daylight with gentle frontal fill reflected from the snow.",
      "Retain texture in the bright snow and prevent excessive blue color spill.",
      "Balance cool blue-gray surroundings with neutral portrait illumination and clear winter colors.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Warm, practical and polished winter outerwear for a snowy forest portrait.",

      direction: text(
        "Choose insulated winter coats, refined wool coats, or understated parkas layered over sweaters.",
        "Use softly knitted scarves and realistic cold-weather coverage.",
        "Balance darker coats with warm cream, camel, and muted red accents against the snow.",
        "Keep collars, scarves, and hoods away from facial features.",
      ),

      palette: [
        "dark navy",
        "charcoal",
        "warm cream",
        "dark olive",
        "muted red",
        "camel",
        "soft beige",
        "forest green",
      ],

      exclude: [
        ...COMMON_EXCLUSIONS,
        "summer clothing",
        "short sleeves",
        "ski goggles",
        "face-covering scarves",
        "oversized hoods",
        "neon ski clothing",
        "bulky expedition equipment",
      ],
    }),

    example: example5(
      grandfather(
        70,
        "a dark navy winter coat with a warm charcoal scarf",
      ),

      grandmother(
        67,
        "a cream insulated winter coat with a soft beige wool scarf",
      ),

      son(
        40,
        "an understated dark olive winter parka",
      ),

      grandson(
        12,
        "a warm muted red insulated jacket and knitted scarf",
      ),

      daughterInLaw(
        38,
        "a light camel winter coat with a cream scarf",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 019 — SPRING BLOSSOM GARDEN
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-019",

    name_mn: "Хаврын цэцэрлэг",
    name_en: "Spring Blossom Garden",

    description_mn:
      "Ягаан, цагаан цэцэгсээр гоёсон хаврын цэцэрлэгт, өглөөний зөөлөн гэрэлд авахуулсан мэт гэр бүлийн хөрөг.",

    description_en:
      "A bright spring family portrait surrounded by delicate pink and white apple blossoms.",

    group_seat: "white garden bench",

    internal_prompt: text(
      "Use a level, straight-on camera with a 75mm full-frame-equivalent perspective.",
      "Create a spring apple orchard with delicate blush-pink and white blossoms, fresh green grass, and a simple white painted garden bench.",
      "Frame the upper outer edges with flowering branches while leaving the central portrait area open.",
      "Add scattered petals on the grass and layers of flowering trees in the distance.",
      "Use morning sunlight filtered through thin cloud, with gentle backlighting on the blossoms and broad diffused frontal illumination.",
      "Retain highlight detail in the petals and use restrained pastel colors without artificial glow.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Elegant spring clothing with light layers and subtle pastel accents.",

      direction: text(
        "Choose lightweight blazers, relaxed collared shirts, pastel cardigans, cotton blouses, softly flowing dresses, and tailored trousers.",
        "Favor solid colors with delicate fabric movement.",
        "Balance blush and lavender accents with muted blue, sage, or beige to maintain separation from the blossoms and white bench.",
      ),

      palette: [
        "light beige",
        "pale blue",
        "blush pink",
        "soft cream",
        "pastel lavender",
        "muted sage",
        "warm ivory",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "heavy winter coats",
        "busy floral patterns",
        "wedding gowns",
      ],
    }),

    example: example3(
      grandfather(
        69,
        "a light beige spring blazer over a pale blue shirt",
      ),

      grandmother(
        66,
        "a blush-pink cardigan over a cream dress",
      ),

      daughter(
        37,
        "a flowing pastel lavender spring dress",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 020 — NEW YEAR FAMILY MEMORIES
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-020",

    name_mn: "Шинэ жилийн дурсамж",
    name_en: "New Year Family Memories",

    description_mn:
      "Чимэглэсэн гацуур мод, дулаахан гэрлэн чимэглэлтэй шинэ жилийн баярын гэр бүлийн дурсгалын хөрөг.",

    description_en:
      "A festive New Year family portrait with a decorated fir tree, warm fairy lights, and elegant holiday clothing.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level, straight-on camera with a natural 55mm full-frame-equivalent perspective.",
      "Create a cozy New Year living room with a cream upholstered sofa and a decorated evergreen fir tree positioned to one side.",
      "Include warm white fairy lights, champagne-gold ornaments, deep red accents, an understated garland, and a few wrapped gifts near the edges.",
      "Keep the central background visually quiet.",
      "Use broad diffused key light from camera left with neutral frontal fill.",
      "Let the distant fairy lights form small warm circles of background bokeh without casting orange light onto the group.",
      "Preserve rich festive colors and controlled highlights.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Elegant festive semi-formal clothing for an indoor New Year celebration.",

      direction: text(
        "Choose fine knitted sweaters over collared shirts, elegant cardigans, festive dresses, and softly tailored separates.",
        "Combine rich seasonal colors with cream or ivory layers.",
        "Use subtle textile richness rather than novelty prints or excessive sparkle.",
        "Maintain tonal contrast against the decorated tree and red ornaments.",
      ),

      palette: [
        "forest green",
        "rich burgundy",
        "deep red",
        "warm cream",
        "dark navy",
        "champagne",
        "soft ivory",
        "classic white",
      ],

      exclude: [
        ...CASUAL_EXCLUSIONS,
        "outdoor winter coats",
        "novelty holiday sweaters",
        "Santa costumes",
        "novelty hats",
        "excessive glitter",
      ],
    }),

    example: example5(
      grandfather(
        72,
        "a forest-green knitted sweater over a white collared shirt",
      ),

      grandmother(
        69,
        "a rich burgundy cardigan over a cream blouse",
      ),

      daughter(
        39,
        "an elegant deep red festive dress",
      ),

      granddaughter(
        12,
        "a festive cream and red winter dress",
      ),

      sonInLaw(
        42,
        "a dark navy knitted sweater over a pale collared shirt",
      ),
    ),
  },

  // ───────────────────────────────────────────────────────────
  // 021 — HERITAGE LIBRARY PORTRAIT
  // ───────────────────────────────────────────────────────────

  {
    id: "fam-021",

    name_mn: "Сонгодог номын сан",
    name_en: "Heritage Library Portrait",

    description_mn:
      "Модон номын тавиур, арьсан буйдан, сонгодог интерьер бүхий эрхэмсэг гэр бүлийн хөрөг.",

    description_en:
      "A distinguished family portrait in a classic private library with walnut shelves and a cognac leather sofa.",

    group_seat: "sofa",

    internal_prompt: text(
      "Use a level, straight-on camera with a 65mm full-frame-equivalent perspective.",
      "Create an elegant private library with dark walnut bookshelves, antique books in muted tones, a cognac leather sofa, and subtle brass architectural details.",
      "Include a tall window with linen curtains and a distant reading lamp casting a restrained golden glow.",
      "Keep book spines visually understated without prominent readable titles.",
      "Use diffused window light from camera left with soft frontal fill and subtle separation lighting from the opposite side.",
      "Control reflections on leather and polished wood.",
      "Preserve rich natural colors and detailed shadows for a timeless photographic finish.",
    ),

    group_wardrobe: wardrobe({
      dressCode:
        "Classic heritage-inspired formal clothing with refined tailoring.",

      direction: text(
        "Choose tweed blazers, tailored wool jackets, crisp dress shirts, understated waistcoats, elegant dresses, and refined separates.",
        "Use textured natural fabrics and minimal accessories.",
        "Pair rich dark colors with lighter shirts or subtle contrasting details to maintain separation from the walnut shelves and cognac leather sofa.",
      ),

      palette: [
        "dark brown",
        "dark olive",
        "charcoal",
        "deep navy",
        "warm ivory",
        "cream",
        "muted burgundy",
        "classic white",
      ],

      exclude: [
        ...FORMAL_EXCLUSIONS,
        "outdoor windbreakers",
        "bright novelty clothing",
        "academic costumes",
      ],
    }),

    example: example4(
      grandfather(
        74,
        "a dark brown tweed blazer over a white dress shirt",
      ),

      grandmother(
        70,
        "a dark olive formal dress with understated pearl jewelry",
      ),

      son(
        44,
        "a charcoal tailored blazer over a light cream shirt",
      ),

      daughter(
        40,
        "a dark navy formal dress with minimal jewelry",
      ),
    ),
  },
];

// ─────────────────────────────────────────────────────────────
// DATABASE RECORD BUILDER
// ─────────────────────────────────────────────────────────────

function buildPreset(definition) {
  const sortOrder = Number(
    definition.id.replace("fam-", ""),
  );

  const createdAt =
    definition.id === "fam-001"
      ? "2026-06-04T16:30:36.966217+00:00"
      : "2026-12-14T03:52:50.086112+00:00";

  return {
    id: definition.id,

    category_id:
      COMMON_METADATA.category_id,

    name_mn:
      definition.name_mn,

    name_en:
      definition.name_en,

    output_ratio:
      COMMON_METADATA.output_ratio,

    steps:
      COMMON_METADATA.steps,

    price_mnt:
      COMMON_METADATA.price_mnt,

    eta_min:
      COMMON_METADATA.eta_min,

    warnings_mn: [
      ...WARNINGS_MN,
    ],

    internal_prompt:
      definition.internal_prompt,

    example_output:
      EXAMPLE_OUTPUTS[definition.id] ??
      DEFAULT_EXAMPLE_OUTPUT,

    example_inputs: [
      ...EXAMPLE_INPUTS,
    ],

    options:
      COMMON_METADATA.options,

    required_uploads:
      COMMON_METADATA.required_uploads,

    sort_order:
      sortOrder,

    created_at:
      createdAt,

    ai_model:
      COMMON_METADATA.ai_model,

    is_active:
      ACTIVE_PRESETS.has(
        definition.id,
      ),

    description_mn:
      definition.description_mn,

    description_en:
      definition.description_en,

    required_min:
      COMMON_METADATA.required_min,

    required_max:
      COMMON_METADATA.required_max,

    example_type:
      COMMON_METADATA.example_type,

    example_before:
      COMMON_METADATA.example_before,

    example_output_prompt:
      buildExamplePrompt(definition),

    public_discount_pct:
      COMMON_METADATA.public_discount_pct,

    group_seat:
      definition.group_seat,

    group_wardrobe: {
      mode:
        definition.group_wardrobe.mode,

      exclude: [
        ...definition.group_wardrobe.exclude,
      ],

      palette: [
        ...definition.group_wardrobe.palette,
      ],

      direction:
        definition.group_wardrobe.direction,

      dressCode:
        definition.group_wardrobe.dressCode,
    },
  };
}

// ─────────────────────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────────────────────

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function validateDefinitions(definitions) {
  assert(
    definitions.length === 21,
    "Exactly 21 family presets are required.",
  );

  const ids = new Set();

  for (const definition of definitions) {
    const {
      id,
      internal_prompt,
      group_wardrobe,
      group_seat,
      example,
    } = definition;

    assert(
      /^fam-\d{3}$/.test(id),
      `Invalid preset ID: ${id}`,
    );

    assert(
      !ids.has(id),
      `Duplicate preset ID: ${id}`,
    );

    ids.add(id);

    assert(
      definition.name_mn?.trim(),
      `Missing name_mn: ${id}`,
    );

    assert(
      definition.name_en?.trim(),
      `Missing name_en: ${id}`,
    );

    assert(
      definition.description_mn?.trim(),
      `Missing description_mn: ${id}`,
    );

    assert(
      definition.description_en?.trim(),
      `Missing description_en: ${id}`,
    );

    assert(
      internal_prompt?.trim(),
      `Missing internal_prompt: ${id}`,
    );

    assert(
      group_seat?.trim(),
      `Missing group_seat: ${id}`,
    );

    assert(
      group_wardrobe?.mode === "replace",
      `Invalid wardrobe mode: ${id}`,
    );

    assert(
      group_wardrobe.dressCode?.trim(),
      `Missing wardrobe dress code: ${id}`,
    );

    assert(
      group_wardrobe.direction?.trim(),
      `Missing wardrobe direction: ${id}`,
    );

    assert(
      Array.isArray(group_wardrobe.palette) &&
      group_wardrobe.palette.length > 0,
      `Missing palette: ${id}`,
    );

    assert(
      Array.isArray(group_wardrobe.exclude) &&
      group_wardrobe.exclude.length > 0,
      `Missing exclusion list: ${id}`,
    );

    assert(
      new Set(
        group_wardrobe.palette,
      ).size === group_wardrobe.palette.length,
      `Duplicate palette colors: ${id}`,
    );

    assert(
      new Set(
        group_wardrobe.exclude,
      ).size === group_wardrobe.exclude.length,
      `Duplicate exclusions: ${id}`,
    );

    assert(
      example.front.length === 2,
      `Invalid example front row: ${id}`,
    );

    const exampleCount =
      example.front.length +
      example.back.length;

    assert(
      exampleCount >=
        COMMON_METADATA.required_min &&
      exampleCount <=
        COMMON_METADATA.required_max,
      `Invalid example person count: ${id}`,
    );

    // Production scene prompts must not contain example
    // identities, fixed group counts or reference mapping.

    const forbiddenScenePatterns = [
      /\bimage\s+\d+\b/i,
      /\byear-old\b/i,
      /\bgrandfather\b/i,
      /\bgrandmother\b/i,
      /\bgrandson\b/i,
      /\bgranddaughter\b/i,
      /\bson-in-law\b/i,
      /\bdaughter-in-law\b/i,
      /\bexactly\s+(two|three|four|five|\d+)\s+people\b/i,
      /\bgenerate entirely original\b/i,
      /\breference image\b/i,
      /\bfront row\b/i,
      /\bback row\b/i,
      /\b4:3\b/i,
    ];

    for (const pattern of forbiddenScenePatterns) {
      assert(
        !pattern.test(internal_prompt),
        `Scene prompt contains non-scene instructions: ${id} (${pattern})`,
      );
    }

    if (definition.traditionalDeel) {
      assert(
        /Mongolian deel/i.test(
          group_wardrobe.direction,
        ),
        `Missing Mongolian deel construction: ${id}`,
      );
    }
  }

  for (let i = 1; i <= 21; i++) {
    const id =
      `fam-${String(i).padStart(3, "0")}`;

    assert(
      ids.has(id),
      `Missing preset: ${id}`,
    );
  }
}

function validateRecords(records) {
  const expectedKeys = [
    "id",
    "category_id",
    "name_mn",
    "name_en",
    "output_ratio",
    "steps",
    "price_mnt",
    "eta_min",
    "warnings_mn",
    "internal_prompt",
    "example_output",
    "example_inputs",
    "options",
    "required_uploads",
    "sort_order",
    "created_at",
    "ai_model",
    "is_active",
    "description_mn",
    "description_en",
    "required_min",
    "required_max",
    "example_type",
    "example_before",
    "example_output_prompt",
    "public_discount_pct",
    "group_seat",
    "group_wardrobe",
  ];

  for (const record of records) {
    const keys = Object.keys(record);

    assert(
      keys.length === expectedKeys.length,
      `Unexpected field count: ${record.id}`,
    );

    for (const key of expectedKeys) {
      assert(
        Object.hasOwn(record, key),
        `Missing ${key}: ${record.id}`,
      );

      assert(
        record[key] !== undefined,
        `Undefined ${key}: ${record.id}`,
      );
    }

    assert(
      record.example_output_prompt.includes(
        record.internal_prompt,
      ),
      `Example scene mismatch: ${record.id}`,
    );

    assert(
      record.example_output_prompt.includes(
        record.group_seat,
      ),
      `Example furniture mismatch: ${record.id}`,
    );

    assert(
      record.example_output_prompt.includes(
        "4:3 aspect ratio",
      ),
      `Example ratio mismatch: ${record.id}`,
    );

    assert(
      record.example_inputs.length === 3,
      `Unexpected example input count: ${record.id}`,
    );

    assert(
      record.price_mnt === 8900,
      `Unexpected price: ${record.id}`,
    );

    assert(
      record.required_min === 2 &&
      record.required_max === 5,
      `Unexpected upload limits: ${record.id}`,
    );

    assert(
      record.is_active ===
        ACTIVE_PRESETS.has(record.id),
      `Unexpected active status: ${record.id}`,
    );
  }

  assert(
    records.filter((r) => r.is_active).length === 4,
    "Expected exactly four active presets.",
  );
}

function validateWardrobeLimits(records) {
  const L = WARDROBE_LIMITS;
  for (const { id, group_wardrobe: w } of records) {
    assert(w.dressCode.length <= L.dressCode, `dressCode too long: ${id}`);
    assert(w.direction.length <= L.direction, `direction too long: ${id}`);
    assert(w.palette.length <= L.palette, `Too many palette colors: ${id}`);
    assert(w.exclude.length <= L.exclude, `Too many exclusions: ${id}`);
    assert(w.palette.every((c) => c.trim() && c.length <= L.paletteItem), `Invalid palette color: ${id}`);
    assert(w.exclude.every((e) => e.trim() && e.length <= L.excludeItem), `Invalid exclusion: ${id}`);
    const lower = (xs) => new Set(xs.map((x) => x.trim().toLowerCase()));
    assert(lower(w.palette).size === w.palette.length, `Duplicate palette colors (case-insensitive): ${id}`);
    assert(lower(w.exclude).size === w.exclude.length, `Duplicate exclusions (case-insensitive): ${id}`);
  }
}

// Fields outside the refactor must equal the live records, so the generator
// can never drift from production metadata unnoticed.
function checkAgainstBase(records, base) {
  const byId = new Map(base.map((r) => [r.id, r]));
  const problems = [];
  for (const record of records) {
    const live = byId.get(record.id);
    if (!live) {
      problems.push(`${record.id}: missing from the base export`);
      continue;
    }
    for (const key of Object.keys(record)) {
      if (REFACTORED_FIELDS.includes(key)) continue;
      if (JSON.stringify(live[key]) !== JSON.stringify(record[key])) {
        problems.push(`${record.id}.${key}: base ${JSON.stringify(live[key])} ≠ generated ${JSON.stringify(record[key])}`);
      }
    }
  }
  assert(!problems.length, `Metadata differs from the base export:\n${problems.join("\n")}`);
}

// ─── SQL (targeted update of existing records) ───────────────

function dollarQuote(value, tag) {
  assert(!value.includes(`$${tag}$`), `Value contains $${tag}$`);
  return `$${tag}$${value}$${tag}$`;
}

function sqlValue(key, value) {
  if (key === "group_wardrobe") return `${dollarQuote(JSON.stringify(value, null, 2), "j")}::jsonb`;
  if (key === "warnings_mn") return `array[${value.map((v) => dollarQuote(v, "t")).join(", ")}]::text[]`;
  if (value === null) return "null";
  return dollarQuote(value, "t");
}

function updateStatement(record, indent = "") {
  const sets = REFACTORED_FIELDS.map((k) => `${indent}  ${k} = ${sqlValue(k, record[k])}`).join(",\n");
  return `${indent}update public.presets set\n${sets}\n${indent}where id = '${record.id}' and category_id = 'cat-family';`;
}

function buildSql(records, base) {
  const ids = records.map((r) => `'${r.id}'`).join(", ");
  const byId = base && new Map(base.map((r) => [r.id, r]));
  const rollback = base
    ? records.map((r) => updateStatement(byId.get(r.id))).join("\n\n")
    : "-- No --base export was given: back up the seven fields before applying.";
  return `-- ============================================================
-- 0036_family_presets_v5
-- Family presets v5 content (docs/family-presets-v5.md), generated by
-- scripts/generate-family-presets-v5.mjs — edit the generator, not this file.
--
-- Updates ONLY: ${REFACTORED_FIELDS.join(", ")}
-- of the 21 existing cat-family presets fam-001…fam-021. Never inserts or
-- deletes; ids, prices, active flags, example images, model etc. are untouched.
-- The transaction aborts if any of the 21 rows is missing, so nothing is
-- applied partially. Re-running is idempotent.
--
-- Apply manually (Supabase SQL editor or psql) after review; rollback is the
-- block at the end (previous values exported from production).
-- ============================================================

begin;

do $$
declare
  missing text;
begin
  select string_agg(t.want, ', ') into missing
  from unnest(array[${ids}]::text[]) as t(want)
  where not exists (
    select 1 from public.presets p where p.id = t.want and p.category_id = 'cat-family'
  );
  if missing is not null then
    raise exception 'family presets missing: %', missing;
  end if;
end $$;

${records.map((r) => updateStatement(r)).join("\n\n")}

commit;

/* ------------------------------------------------------------
Rollback — restores the previous values of the seven fields:

begin;

${rollback}

commit;
------------------------------------------------------------ */
`;
}

// ─────────────────────────────────────────────────────────────
// GENERATE
// ─────────────────────────────────────────────────────────────

validateDefinitions(DEFINITIONS);

const presets = DEFINITIONS
  .map(buildPreset)
  .sort(
    (a, b) => a.sort_order - b.sort_order,
  );

validateRecords(presets);
validateWardrobeLimits(presets);

const basePath = argValue("--base");
const base = basePath ? JSON.parse(readFileSync(basePath, "utf8")) : null;
if (base) checkAgainstBase(presets, base);

const outputFile = argValue("--out") ?? "docs/family-presets-v5/family-presets-v5.json";

const serialized =
  JSON.stringify(presets, null, 2) + "\n";

// Confirm the serialized JSON can be parsed.
JSON.parse(serialized);

mkdirSync(dirname(outputFile), { recursive: true });
writeFileSync(
  outputFile,
  serialized,
  "utf8",
);

const sqlFile = argValue("--sql");
if (sqlFile) {
  mkdirSync(dirname(sqlFile), { recursive: true });
  writeFileSync(sqlFile, buildSql(presets, base), "utf8");
}

// ─── Console summary ─────────────────────────────────────────

console.log("");
console.log("Family Presets v5");
console.log("────────────────────────────────────────");

console.table(
  presets.map((preset) => ({
    id: preset.id,
    name: preset.name_en,
    active: preset.is_active,
    seat: preset.group_seat,
    sceneWords: preset.internal_prompt.trim().split(/\s+/).length,
    wardrobeWords: preset.group_wardrobe.direction.trim().split(/\s+/).length,
    exampleWords: preset.example_output_prompt.trim().split(/\s+/).length,
  })),
);

console.log("");
console.log(`Generated: ${presets.length} presets`);
console.log(`Active: ${presets.filter((p) => p.is_active).length}`);
console.log(`Inactive: ${presets.filter((p) => !p.is_active).length}`);
console.log(`Traditional deel presets: ${DEFINITIONS.filter((p) => p.traditionalDeel).length}`);
if (base) console.log(`Metadata matches base export: ${basePath}`);
console.log(`Output: ${outputFile}`);
if (sqlFile) console.log(`SQL: ${sqlFile}`);
console.log("All validations passed.");
