Энэ prompt нь хэрэглэгчийн бодит зурагтай захиалгын `prompt builder`-ээр үүссэн эцсийн prompt-той аль болох адилхан бүтэцтэй байх боловч **reference зураг оруулахгүйгээр шууд зураг үүсгэхэд** зориулагдана.

## 1. Example зураг үүсгэх үндсэн шаардлага

Бүх 20 preset-д дараах шаардлагыг баримтална.

| Үзүүлэлт | Шаардлага |
|---|---|
| Хүний тоо | 3–5 хүн |
| Үндэстэн | Монгол хүмүүс |
| Өвөө | Заавал 1 хүн, 68–74 настай |
| Эмээ | Заавал 1 хүн, 65–71 настай |
| Бусад хүмүүс | Насанд хүрсэн хүүхдүүд, ач зээ |
| Байрлал | Өвөө, эмээ урд эгнээнд сууна |
| Арын эгнээ | 1–3 хүн зогсоно |
| Харах чиглэл | Камер луу |
| Сэтгэл хөдлөл | Зөөлөн, байгалийн инээмсэглэл |
| Хувцас | Орчиндоо тохирсон, өөр хоорондоо зохицсон |
| Зургийн харьцаа | 4:3 landscape |
| Зургийн төрөл | Photorealistic professional photography |
| Reference images | Шаардлагагүй |

**Чухал:** Бүх preset дээр яг ижил хувцастай, ижил насны, ижил байрлалтай гэр бүл үүсгэхгүй. Ингэснээр website дээр preset-үүд хоорондоо илүү ялгаатай, сонирхолтой харагдана.

---

# 2. Prompt builder-т хийх өөрчлөлт

Одоогийн builder:

```text
Create one photorealistic family portrait using
all five reference people exactly once.
```

Example prompt:

```text
Create one photorealistic family portrait of exactly
five Mongolian family members from Mongolia, consisting
of an elderly grandfather, an elderly grandmother,
two adult family members, and one grandchild.

Generate entirely original, realistic individuals.
```

Одоогийн builder:

```text
Front row — seated side by side on the same sofa,
from left to right:

- Left seat: Image 1.
- Right seat: Image 2.
```

Example prompt:

```text
Front row — seated side by side on the same sofa,
from left to right:

- Left seat: A 72-year-old Mongolian grandfather
  with short silver-gray hair and a naturally aged face.

- Right seat: A 68-year-old Mongolian grandmother
  with neatly styled gray hair and a gentle expression.
```

Өөрөөр хэлбэл `Image 1`, `Image 2` гэх reference-ийн оронд хүний нас, хүйс, төрх, хувцасны тодорхойлолт орно.

Харин дараах хэсгүүдийг хэвээр хадгална.

- Front row positioning
- Back row positioning
- Seating relationships
- Body proportions
- Camera direction
- Dynamic framing
- Environment
- Lighting
- Color treatment
- `internal_prompt`

---

# 3. Preset бүрийн example зурагт ашиглах хүмүүс

| ID | Preset | Хүн | Бүрэлдэхүүн | Хувцасны стиль |
|---|---|---:|---|---|
| fam-001 | Гэр бүл | 4 | Өвөө, эмээ, хүү, охин | Modern casual |
| fam-002 | Цагаан интерьер | 5 | Өвөө, эмээ, хүү, бэр, ач хүү | White & beige |
| fam-003 | Дулаахан гэр | 3 | Өвөө, эмээ, охин | Earth tones |
| fam-004 | Тансаг зочны өрөө | 4 | Өвөө, эмээ, хүү, охин | Smart formal |
| fam-005 | Цэцэгт хөндий | 5 | Өвөө, эмээ, охин, хүргэн, зээ охин | Soft pastel |
| fam-006 | Монголын тал нутаг | 4 | Өвөө, эмээ, хүү, охин | Монгол дээл |
| fam-007 | Хангайн уулс | 5 | Өвөө, эмээ, хүү, бэр, ач хүү | Natural outdoor |
| fam-008 | Хөвсгөлийн эрэг | 3 | Өвөө, эмээ, хүү | Summer casual |
| fam-009 | Говийн нар жаргалт | 4 | Өвөө, эмээ, хүү, охин | Earth-tone deel |
| fam-010 | Тооноор тусах наран | 5 | Өвөө, эмээ, хүү, бэр, ач хүү | Traditional deel |
| fam-011 | Цагаан эсгий гэр | 3 | Өвөө, эмээ, охин | Ivory modern deel |
| fam-012 | Алтан хээтэй хоймор | 4 | Өвөө, эмээ, хүү, охин | Luxury deel |
| fam-013 | Цагаан студи | 5 | Өвөө, эмээ, охин, хүргэн, зээ охин | White & light blue |
| fam-014 | Сонгодог хөрөг | 4 | Өвөө, эмээ, хүү, охин | Dark formal |
| fam-015 | Зөөлөн бор студи | 3 | Өвөө, эмээ, охин | Beige & brown |
| fam-016 | Пастель студи | 5 | Өвөө, эмээ, хүү, бэр, ач охин | Pastel |
| fam-017 | Намрын хусан ой | 4 | Өвөө, эмээ, хүү, охин | Autumn fashion |
| fam-018 | Цаст өвөл | 5 | Өвөө, эмээ, хүү, бэр, ач хүү | Winter fashion |
| fam-019 | Хаврын цэцэрлэг | 3 | Өвөө, эмээ, охин | Spring pastel |
| fam-020 | Шинэ жилийн дурсамж | 5 | Өвөө, эмээ, охин, хүргэн, зээ охин | Christmas |
| fam-021 | Сонгодог номын сан | 4 | Өвөө, эмээ, хүү, охин | Classic elegant |

---

# 4. Жишээ эцсийн prompt — fam-010

**Тооноор тусах наран**

Доорх нь ямар нэг reference зураггүйгээр шууд image model-д өгөхөд бэлэн эцсийн prompt.

```text
Create one photorealistic family portrait of exactly five Mongolian family members from Mongolia. Generate entirely original, realistic individuals. The family consists of one elderly grandfather, one elderly grandmother, two younger adults, and one grandchild. Left and right are from the viewer's perspective.

Front row — seated side by side on the same painted wooden bench, from left to right:

- Left seat: A 72-year-old Mongolian grandfather with short silver-gray hair, a naturally aged face, visible age lines, and a calm, dignified expression. He wears a traditional deep navy-blue Mongolian deel with subtle woven patterns and a muted golden sash.

- Right seat: A 68-year-old Mongolian grandmother with neatly gathered gray hair, natural facial wrinkles, and a gentle, welcoming expression. She wears an elegant burgundy Mongolian deel with restrained traditional gold trim.

Back row — standing behind the painted wooden bench:

- Back left: Their 42-year-old Mongolian son with short black hair, wearing a refined dark teal traditional Mongolian deel with a simple sash.

- Back center: Their 12-year-old Mongolian grandson with neatly combed black hair, wearing a light blue traditional Mongolian deel.

- Back right: Their 39-year-old Mongolian daughter-in-law with naturally styled dark hair, wearing an elegant soft golden-beige traditional Mongolian deel.

Both elderly grandparents are seated at the same height. The adult son stands directly behind the grandfather, with his face visible above the grandfather's head. The grandson stands behind and between the grandparents, with his face clearly visible above the gap between their heads. The daughter-in-law stands directly behind the grandmother, with her face visible above the grandmother's head.

Keep these exact positions. Include exactly five people, with no additional people or duplicated individuals.

All five people are authentic, contemporary Mongolian individuals from Mongolia. Give each person distinct and individually recognizable facial characteristics, natural variations in complexion, realistic facial anatomy, and age-appropriate skin texture.

The grandparents must look genuinely elderly, with natural wrinkles, gray hair, and age-appropriate facial features. Do not artificially rejuvenate them or remove their natural signs of aging.

Create a believable family resemblance where appropriate without making different people look identical.

Everyone looks toward the camera with relaxed, natural expressions and subtle, genuine smiles. Convey the warmth and emotional connection of a real multigenerational family portrait without exaggerated posing.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group.

Respect age-appropriate differences in height, shoulder width, head-to-body ratio, and body proportions. The child must retain realistic proportions appropriate to his age.

Keep every person's face and eyes clearly in focus. Use sufficient depth of field for both the seated and standing rows. Allow only the distant background and nonessential decorative elements to become softly out of focus.

Photograph the interior straight on from the entrance side of a spacious Mongolian ger with a level camera and a natural 40mm full-frame perspective.

Include the seated people's laps and leave space above all standing people's heads.

Set the portrait in the northern honor area, the khoimor, with a traditional painted wooden bench, authentic orange-red furniture, restrained Mongolian ornamental patterns, and white felt lining.

Include a glimpse of the circular wooden toono roof crown and radiating painted uni roof poles in the upper background where framing allows.

Let a soft shaft of sunlight enter through the open toono and fall diagonally onto the nearby felt wall and wooden floor.

Keep the direct beam away from the faces. Use broad diffused daylight reflected from the white felt to illuminate the portrait evenly.

Preserve the authentic circular architecture, handcrafted woodwork, and warm cultural atmosphere without excessive decoration.

The result must look like one photograph captured by a professional photographer using a single camera at a single moment. Maintain coherent lighting direction, realistic contact shadows, consistent color temperature, and natural photographic detail across all five people.

Preserve realistic skin texture, fine wrinkles, individual hair strands, and authentic fabric textures. Avoid excessive beauty retouching, artificial skin smoothing, plastic-looking faces, duplicated features, anatomical distortions, and pasted-on appearances.

Create a polished but believable professional family photograph suitable for printing and framing.

Horizontal landscape composition, 4:3 aspect ratio. No text, no logos, no watermark, no border, and no collage.
```

---

# 5. Бүх 21 preset-ийн example prompt-ийг автоматаар үүсгэх

Өмнөх `family-presets.md` файлаа дахин ашиглая.

21 ширхэг маш урт prompt-ийг тус тусад нь гараар засварлахаас илүүтэйгээр **example prompt builder** тусдаа хийвэл цаашдаа шинэ preset нэмэхэд илүү хялбар.

Доорх script:

- Өмнөх `family-presets.md` файлыг уншина.
- `fam-001` preset-ийг нэмнэ.
- Preset бүрд зориулсан хүмүүсийн тодорхойлолт үүсгэнэ.
- Хувцас, нас, гэр бүлийн бүрэлдэхүүнийг тохируулна.
- Таны одоогийн builder-тэй төстэй эцсийн prompt үүсгэнэ.
- `example_output_prompt` талбарыг дүүргэнэ.
- Preset бүрийн prompt-ийг тусдаа `.txt` файл болгоно.
- Бүх prompt-ийг нэг `.md` файл болгоно.
- Database update хийхэд зориулсан `.json` файл гаргана.

## Файлын нэр: `generate-family-example-prompts.mjs`

```javascript
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";

// ============================================================
// CONFIGURATION
// ============================================================

const INPUT_FILE = "family-presets.md";

const OUTPUT_DIRECTORY = "family-example-prompts";

mkdirSync(OUTPUT_DIRECTORY, {
  recursive: true,
});

// ============================================================
// ORIGINAL PRESET
// ============================================================

const ORIGINAL_PRESET = {
  id: "fam-001",

  name_mn: "Гэр бүл",

  name_en: "Family at Home",

  group_seat: "sofa",

  sort_order: 1,

  internal_prompt:
    "Photograph the sofa straight on with a level camera. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.",
};

// ============================================================
// READ MARKDOWN PRESETS
// ============================================================

const markdown = readFileSync(
  INPUT_FILE,
  "utf8"
);

const jsonBlocks = [
  ...markdown.matchAll(
    /^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm
  ),
];

const markdownPresets = jsonBlocks
  .map((match) => JSON.parse(match[1].trim()))
  .filter((preset) =>
    /^fam-\d{3}$/.test(preset.id)
  );

const presets = [
  ORIGINAL_PRESET,

  ...markdownPresets.filter(
    (preset) => preset.id !== "fam-001"
  ),
].sort(
  (a, b) => a.sort_order - b.sort_order
);

// ============================================================
// FAMILY DEFINITIONS
// ============================================================

const FAMILY_TYPES = {
  daughter: [
    "daughter",
  ],

  son: [
    "son",
  ],

  siblings: [
    "son",
    "daughter",
  ],

  sonFamilyBoy: [
    "son",
    "grandson",
    "daughterInLaw",
  ],

  sonFamilyGirl: [
    "son",
    "granddaughter",
    "daughterInLaw",
  ],

  daughterFamilyGirl: [
    "daughter",
    "granddaughter",
    "sonInLaw",
  ],
};

// ============================================================
// PRESET-SPECIFIC FAMILY AND WARDROBE
//
// ages:
// grandfather, grandmother, back-left, back-center, back-right
//
// wardrobe:
// grandfather, grandmother, back-left, back-center, back-right
// ============================================================

const EXAMPLE_CONFIG = {

  // ----------------------------------------------------------
  // fam-001 — Family at Home
  // ----------------------------------------------------------

  "fam-001": {
    family: "siblings",

    ages: [70, 67, 41, 36],

    wardrobe: [
      "a soft navy-blue knitted cardigan over a light blue collared shirt",

      "a cream-colored knitted cardigan over a warm ivory blouse",

      "a light beige casual button-up shirt",

      "a muted sage-green knitted sweater",
    ],
  },

  // ----------------------------------------------------------
  // fam-002 — Bright Scandinavian Home
  // ----------------------------------------------------------

  "fam-002": {
    family: "sonFamilyBoy",

    ages: [72, 68, 42, 12, 39],

    wardrobe: [
      "a light oatmeal knitted sweater over a crisp white shirt",

      "an elegant ivory cardigan over a pale beige blouse",

      "a modern white linen button-up shirt",

      "a soft beige crew-neck sweater",

      "a cream-colored minimalist blouse with a natural linen texture",
    ],
  },

  // ----------------------------------------------------------
  // fam-003 — Warm Japandi Home
  // ----------------------------------------------------------

  "fam-003": {
    family: "daughter",

    ages: [71, 68, 38],

    wardrobe: [
      "a warm chocolate-brown knitted cardigan over a light beige shirt",

      "a soft camel-colored cashmere sweater",

      "a relaxed cream linen blouse with understated tailoring",
    ],
  },

  // ----------------------------------------------------------
  // fam-004 — Luxury Living Room
  // ----------------------------------------------------------

  "fam-004": {
    family: "siblings",

    ages: [73, 69, 43, 37],

    wardrobe: [
      "a tailored charcoal-gray suit with a clean white dress shirt",

      "an elegant champagne-colored formal dress with understated pearl earrings",

      "a modern navy-blue suit with a pale dress shirt",

      "a refined ivory formal dress with minimal jewelry",
    ],
  },

  // ----------------------------------------------------------
  // fam-005 — Wildflower Valley
  // ----------------------------------------------------------

  "fam-005": {
    family: "daughterFamilyGirl",

    ages: [69, 66, 38, 11, 40],

    wardrobe: [
      "a light beige linen jacket over an ivory shirt",

      "a soft lavender summer dress with a lightweight cream cardigan",

      "a flowing pale blush-pink summer dress",

      "an age-appropriate pastel yellow cotton summer dress",

      "a light blue linen button-up shirt",
    ],
  },

  // ----------------------------------------------------------
  // fam-006 — Endless Mongolian Steppe
  // ----------------------------------------------------------

  "fam-006": {
    family: "siblings",

    ages: [74, 70, 45, 39],

    wardrobe: [
      "an authentic dark blue Mongolian deel with a traditional muted yellow sash",

      "a traditional deep burgundy Mongolian deel with delicate woven trim",

      "a simple forest-green Mongolian deel with a dark sash",

      "an elegant sky-blue Mongolian deel with understated silver trim",
    ],
  },

  // ----------------------------------------------------------
  // fam-007 — Khangai Mountain Retreat
  // ----------------------------------------------------------

  "fam-007": {
    family: "sonFamilyBoy",

    ages: [70, 67, 41, 13, 38],

    wardrobe: [
      "a dark olive-green outdoor jacket over a warm beige sweater",

      "a soft cream knitted cardigan with a muted earthy scarf",

      "a natural brown casual outdoor jacket over a light shirt",

      "a muted blue casual sweatshirt appropriate for a mountain outing",

      "a light beige outdoor jacket over a natural cotton top",
    ],
  },

  // ----------------------------------------------------------
  // fam-008 — Khuvsgul Lakeside
  // ----------------------------------------------------------

  "fam-008": {
    family: "son",

    ages: [68, 65, 37],

    wardrobe: [
      "a pale blue summer button-up shirt with a lightweight navy cardigan",

      "a relaxed white summer blouse with a soft turquoise cardigan",

      "a light cream linen shirt with an open collar",
    ],
  },

  // ----------------------------------------------------------
  // fam-009 — Gobi Golden Sunset
  // ----------------------------------------------------------

  "fam-009": {
    family: "siblings",

    ages: [72, 69, 43, 38],

    wardrobe: [
      "a traditional deep brown Mongolian deel with a warm golden sash",

      "a muted terracotta Mongolian deel with delicate traditional trim",

      "a refined sand-colored Mongolian deel with a dark brown sash",

      "an elegant ivory Mongolian deel with subtle copper-colored embroidery",
    ],
  },

  // ----------------------------------------------------------
  // fam-010 — Sunlight Through the Toono
  // ----------------------------------------------------------

  "fam-010": {
    family: "sonFamilyBoy",

    ages: [72, 68, 42, 12, 39],

    wardrobe: [
      "a traditional deep navy-blue Mongolian deel with subtle woven patterns and a muted golden sash",

      "an elegant burgundy Mongolian deel with restrained traditional gold trim",

      "a refined dark teal traditional Mongolian deel with a simple sash",

      "a light blue traditional Mongolian deel",

      "an elegant soft golden-beige traditional Mongolian deel",
    ],
  },

  // ----------------------------------------------------------
  // fam-011 — White Felt Ger
  // ----------------------------------------------------------

  "fam-011": {
    family: "daughter",

    ages: [70, 66, 36],

    wardrobe: [
      "a light gray traditional Mongolian deel with a muted blue sash",

      "an ivory Mongolian deel with subtle pale golden detailing",

      "a modern cream-colored Mongolian deel with delicate minimalist embroidery",
    ],
  },

  // ----------------------------------------------------------
  // fam-012 — Golden Heritage Ger
  // ----------------------------------------------------------

  "fam-012": {
    family: "siblings",

    ages: [74, 71, 45, 40],

    wardrobe: [
      "a premium deep royal-blue silk Mongolian deel with a traditional golden sash and restrained woven motifs",

      "a luxurious dark burgundy silk Mongolian deel with elegant traditional gold embroidery",

      "a refined dark emerald-green Mongolian deel with a matching sash",

      "an elegant deep teal silk Mongolian deel with restrained traditional decorative trim",
    ],
  },

  // ----------------------------------------------------------
  // fam-013 — Pure White Studio
  // ----------------------------------------------------------

  "fam-013": {
    family: "daughterFamilyGirl",

    ages: [69, 66, 37, 11, 40],

    wardrobe: [
      "a light blue collared shirt with a pale gray knitted cardigan",

      "a clean white blouse with a light cream cardigan",

      "a minimalist white studio portrait dress",

      "an age-appropriate pale blue cotton dress",

      "a crisp white button-up shirt with subtle tailoring",
    ],
  },

  // ----------------------------------------------------------
  // fam-014 — Classic Fine Art Portrait
  // ----------------------------------------------------------

  "fam-014": {
    family: "siblings",

    ages: [73, 69, 44, 39],

    wardrobe: [
      "a classic charcoal tailored suit with a white shirt and a restrained dark tie",

      "an elegant deep burgundy velvet formal dress with small pearl earrings",

      "a dark navy tailored suit with a white dress shirt",

      "a refined dark emerald-green formal dress with minimal jewelry",
    ],
  },

  // ----------------------------------------------------------
  // fam-015 — Timeless Beige Studio
  // ----------------------------------------------------------

  "fam-015": {
    family: "daughter",

    ages: [71, 67, 38],

    wardrobe: [
      "a warm taupe blazer over a light cream shirt",

      "a soft caramel-colored cashmere cardigan over an ivory blouse",

      "a minimalist champagne-beige dress with a natural fabric texture",
    ],
  },

  // ----------------------------------------------------------
  // fam-016 — Modern Pastel Studio
  // ----------------------------------------------------------

  "fam-016": {
    family: "sonFamilyGirl",

    ages: [68, 65, 39, 10, 36],

    wardrobe: [
      "a light gray blazer over a white cotton shirt",

      "a soft dusty-rose blouse with elegant understated tailoring",

      "a pale blue casual shirt",

      "an age-appropriate cream and pastel pink cotton dress",

      "a refined muted sage-green dress",
    ],
  },

  // ----------------------------------------------------------
  // fam-017 — Golden Birch Forest
  // ----------------------------------------------------------

  "fam-017": {
    family: "siblings",

    ages: [72, 68, 41, 37],

    wardrobe: [
      "a classic dark brown wool jacket over a warm knitted sweater",

      "a camel-colored autumn coat with a muted burgundy scarf",

      "a navy-blue wool jacket over a cream sweater",

      "a warm rust-colored autumn coat with a light beige scarf",
    ],
  },

  // ----------------------------------------------------------
  // fam-018 — Winter Wonderland
  // ----------------------------------------------------------

  "fam-018": {
    family: "sonFamilyBoy",

    ages: [70, 67, 40, 12, 38],

    wardrobe: [
      "a dark navy winter coat with a warm charcoal scarf",

      "a cream-colored insulated winter coat with a soft beige wool scarf",

      "a dark olive winter parka with subtle detailing",

      "a warm muted red winter jacket and a knitted scarf",

      "a light camel-colored winter coat with a cream scarf",
    ],
  },

  // ----------------------------------------------------------
  // fam-019 — Spring Blossom Garden
  // ----------------------------------------------------------

  "fam-019": {
    family: "daughter",

    ages: [69, 66, 37],

    wardrobe: [
      "a light beige spring blazer over a pale blue shirt",

      "a soft blush-pink cardigan over a cream dress",

      "a flowing pastel lavender spring dress with natural fabric folds",
    ],
  },

  // ----------------------------------------------------------
  // fam-020 — Festive Family Christmas
  // ----------------------------------------------------------

  "fam-020": {
    family: "daughterFamilyGirl",

    ages: [72, 69, 39, 12, 42],

    wardrobe: [
      "a dark forest-green knitted sweater over a white collared shirt",

      "a rich burgundy knitted cardigan over a soft cream blouse",

      "an elegant deep red holiday dress",

      "an age-appropriate festive cream and red winter dress",

      "a dark navy knitted sweater over a pale collared shirt",
    ],
  },

  // ----------------------------------------------------------
  // fam-021 — Heritage Library Portrait
  // ----------------------------------------------------------

  "fam-021": {
    family: "siblings",

    ages: [74, 70, 44, 40],

    wardrobe: [
      "a distinguished dark brown tweed blazer over a white dress shirt",

      "an elegant dark olive formal dress with understated pearl jewelry",

      "a refined charcoal tailored blazer over a light cream shirt",

      "a sophisticated dark navy formal dress with minimal jewelry",
    ],
  },
};

// ============================================================
// PERSON DESCRIPTIONS
// ============================================================

const PERSON_ROLES = {
  grandfather: {
    title: "grandfather",

    introduction: "An elderly",

    appearance:
      "short silver-gray hair, a naturally aged face, visible age lines, and a calm, dignified expression",

    pronoun: "He",
  },

  grandmother: {
    title: "grandmother",

    introduction: "An elderly",

    appearance:
      "neatly gathered gray hair, natural facial wrinkles, and a gentle, welcoming expression",

    pronoun: "She",
  },

  son: {
    title: "adult son",

    introduction: "Their",

    appearance:
      "short naturally styled black hair and a relaxed, friendly expression",

    pronoun: "He",
  },

  daughter: {
    title: "adult daughter",

    introduction: "Their",

    appearance:
      "naturally styled dark hair and a warm, relaxed expression",

    pronoun: "She",
  },

  daughterInLaw: {
    title: "daughter-in-law",

    introduction: "Their",

    appearance:
      "naturally styled dark hair and an approachable, gentle expression",

    pronoun: "She",
  },

  sonInLaw: {
    title: "son-in-law",

    introduction: "Their",

    appearance:
      "short black hair and a natural, friendly expression",

    pronoun: "He",
  },

  grandson: {
    title: "grandson",

    introduction: "Their",

    appearance:
      "neatly combed black hair, youthful facial features, and a natural cheerful expression",

    pronoun: "He",
  },

  granddaughter: {
    title: "granddaughter",

    introduction: "Their",

    appearance:
      "naturally styled dark hair, youthful facial features, and a gentle cheerful expression",

    pronoun: "She",
  },
};

// ============================================================
// HELPERS
// ============================================================

const NUMBER_WORDS = {
  3: "three",
  4: "four",
  5: "five",
};

function describePerson(role, age, clothing) {
  const person = PERSON_ROLES[role];

  if (!person) {
    throw new Error(
      `Unknown person role: ${role}`
    );
  }

  const intro =
    role === "grandfather" ||
    role === "grandmother"
      ? `A ${age}-year-old Mongolian ${person.title}`
      : `Their ${age}-year-old Mongolian ${person.title}`;

  return (
    `${intro} with ${person.appearance}. ` +
    `${person.pronoun} wears ${clothing}.`
  );
}

function getRoleName(role) {
  return PERSON_ROLES[role].title;
}

function capitalize(value) {
  return (
    value.charAt(0).toUpperCase() +
    value.slice(1)
  );
}

// ============================================================
// FRAMING
// Mirrors the original prompt builder for seated + standing.
// ============================================================

function buildFraming(standingCount) {
  const heads =
    standingCount === 1
      ? "the standing person's head"
      : standingCount === 2
        ? "both standing people's heads"
        : "all standing people's heads";

  return (
    "Include the seated people's laps " +
    `and leave space above ${heads}.`
  );
}

// ============================================================
// SCENE
// Keep original internal_prompt.
// Insert framing after the first sentence.
// ============================================================

function buildScene(
  scenePrompt,
  standingCount,
) {
  const scene = scenePrompt.trim();

  const framing = buildFraming(
    standingCount
  );

  const match = scene.match(
    /^(.+?[.!?])\s+([\s\S]+)$/
  );

  if (!match) {
    return `${scene} ${framing}`;
  }

  return (
    `${match[1]} ` +
    `${framing} ` +
    `${match[2]}`
  );
}

// ============================================================
// FRONT ROW
// ============================================================

function buildFrontRow(
  config,
  seat,
) {
  const grandfather = describePerson(
    "grandfather",
    config.ages[0],
    config.wardrobe[0],
  );

  const grandmother = describePerson(
    "grandmother",
    config.ages[1],
    config.wardrobe[1],
  );

  return [
    `Front row — seated side by side on the same ${seat}, from left to right:`,

    `- Left seat: ${grandfather}`,

    `- Right seat: ${grandmother}`,
  ].join("\n");
}

// ============================================================
// BACK ROW
// ============================================================

function buildBackRow(
  config,
  seat,
) {
  const roles = FAMILY_TYPES[
    config.family
  ];

  const positions =
    roles.length === 1
      ? ["Back center"]
      : roles.length === 2
        ? ["Back left", "Back right"]
        : [
            "Back left",
            "Back center",
            "Back right",
          ];

  const lines = [
    `Back row — standing behind the ${seat}:`,
  ];

  roles.forEach((role, index) => {
    const description = describePerson(
      role,
      config.ages[index + 2],
      config.wardrobe[index + 2],
    );

    lines.push(
      `- ${positions[index]}: ${description}`
    );
  });

  return lines.join("\n");
}

// ============================================================
// POSITIONAL RELATIONSHIPS
// ============================================================

function buildRelations(
  roles,
  seat,
) {
  const level =
    seat === "sofa"
      ? "on the same cushion line"
      : "at the same height";

  const relations = [
    `Both grandparents are seated ${level}.`,
  ];

  if (roles.length === 1) {
    const center = getRoleName(
      roles[0]
    );

    relations.push(
      `The ${center} stands behind and between the grandfather and grandmother, with their face clearly visible above the gap between their heads.`
    );
  }

  if (roles.length === 2) {
    const left = getRoleName(
      roles[0]
    );

    const right = getRoleName(
      roles[1]
    );

    relations.push(
      `The ${left} stands directly behind the grandfather, with their face visible above the grandfather's head.`
    );

    relations.push(
      `The ${right} stands directly behind the grandmother, with their face visible above the grandmother's head.`
    );
  }

  if (roles.length === 3) {
    const left = getRoleName(
      roles[0]
    );

    const center = getRoleName(
      roles[1]
    );

    const right = getRoleName(
      roles[2]
    );

    relations.push(
      `The ${left} stands directly behind the grandfather, with their face visible above the grandfather's head.`
    );

    relations.push(
      `The ${center} stands behind and between the grandparents, with their face clearly visible above the gap between their heads.`
    );

    relations.push(
      `The ${right} stands directly behind the grandmother, with their face visible above the grandmother's head.`
    );
  }

  return relations.join(" ");
}

// ============================================================
// FAMILY INTRODUCTION
// ============================================================

function buildIntroduction(
  total,
) {
  const number = NUMBER_WORDS[
    total
  ];

  const composition =
    total === 3
      ? "one elderly grandfather, one elderly grandmother, and one younger adult family member"
      : total === 4
        ? "one elderly grandfather, one elderly grandmother, and their two adult children"
        : "one elderly grandfather, one elderly grandmother, two younger adults, and one grandchild";

  return [
    `Create one photorealistic family portrait of exactly ${number} Mongolian family members from Mongolia.`,

    "Generate entirely original, realistic individuals.",

    `The family consists of ${composition}.`,

    "Left and right are from the viewer's perspective.",
  ].join(" ");
}

// ============================================================
// IDENTITY
// ============================================================

function buildIdentity(
  total,
) {
  const number = NUMBER_WORDS[
    total
  ];

  return [
    `All ${number} people are Mongolian individuals from Mongolia.`,

    "Give each person distinct and individually recognizable facial characteristics, natural variations in complexion, realistic facial anatomy, and age-appropriate skin texture.",

    "The grandparents must look genuinely elderly, with natural wrinkles, gray hair, and age-appropriate facial features.",

    "Do not artificially rejuvenate them or remove their natural signs of aging.",

    "Create a believable family resemblance where appropriate without making different people look identical.",

    "Preserve individual skin tones and natural skin texture.",

    "Light everyone with the same light described in the scene, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.",
  ].join(" ");
}

// ============================================================
// EXPRESSIONS
// ============================================================

function buildExpressions() {
  return [
    "Everyone looks toward the camera with relaxed, natural expressions and subtle, genuine smiles.",

    "Convey the warmth and emotional connection of a real multigenerational family portrait without exaggerated posing.",

    "Keep shoulders relaxed, posture natural, and visible hands comfortably positioned.",

    "Avoid exaggerated smiles, overly theatrical expressions, and rigid mannequin-like posture.",
  ].join(" ");
}

// ============================================================
// BODY PROPORTIONS
// ============================================================

function buildProportions(
  hasChild,
) {
  const lines = [
    "Keep each person's head naturally scaled to their own neck, shoulders, and torso.",

    "Do not independently enlarge faces to fill the frame or make every head the same size.",

    "Keep the seated and standing rows close enough to look like one group.",

    "Respect age-appropriate differences in height, shoulder width, head-to-body ratio, and body proportions.",
  ];

  if (hasChild) {
    lines.push(
      "The child must retain realistic child proportions appropriate to their age."
    );

    lines.push(
      "Do not enlarge the child to adult size."
    );
  }

  return lines.join(" ");
}

// ============================================================
// FOCUS
// ============================================================

function buildFocus() {
  return [
    "Keep every person's face and eyes clearly in focus.",

    "Use sufficient depth of field for both the seated and standing rows.",

    "Allow only the distant background and nonessential decorative elements to become softly out of focus.",

    "Keep image sharpness and exposure consistent across the group.",
  ].join(" ");
}

// ============================================================
// TRADITIONAL MONGOLIAN CLOTHING
// ============================================================

function buildTraditionalClothing(
  presetId,
) {
  const traditionalPresets = [
    "fam-006",
    "fam-009",
    "fam-010",
    "fam-011",
    "fam-012",
  ];

  if (
    !traditionalPresets.includes(
      presetId
    )
  ) {
    return null;
  }

  return [
    "The traditional clothing must be recognizable as authentic Mongolian deels worn in Mongolia.",

    "Preserve the distinctive high collar, asymmetrical overlapping front closure, traditional fastening details, long sleeves, and realistic fabric construction.",

    "Use elegant traditional Mongolian tailoring rather than theatrical costumes or fantasy clothing.",

    "Keep the decorative patterns restrained, culturally appropriate, and photographically realistic.",

    "Allow each family member to wear a different but harmoniously coordinated color.",

    "Keep all faces and hairstyles clearly visible without oversized ceremonial headwear.",
  ].join(" ");
}

// ============================================================
// PHOTOGRAPHIC INTEGRATION
// ============================================================

function buildPhotographicFinish(
  total,
) {
  const number = NUMBER_WORDS[
    total
  ];

  return [
    "The result must look like one photograph captured by a professional photographer using a single camera at a single moment.",

    `Maintain coherent lighting direction, realistic contact shadows, consistent color temperature, and natural photographic detail across all ${number} people.`,

    "Preserve realistic skin texture, fine wrinkles, individual hair strands, and authentic fabric textures.",

    "Keep visible hands and arms anatomically correct and connected to their own person.",

    "Avoid excessive beauty retouching, artificial skin smoothing, plastic-looking faces, duplicated features, anatomical distortions, and pasted-on appearances.",

    "Create a polished but believable professional family photograph suitable for printing and framing.",
  ].join(" ");
}

// ============================================================
// FINAL PROMPT BUILDER
// ============================================================

function buildExampleOutputPrompt(
  preset,
) {
  const config = EXAMPLE_CONFIG[
    preset.id
  ];

  if (!config) {
    throw new Error(
      `Missing example configuration: ${preset.id}`
    );
  }

  const roles = FAMILY_TYPES[
    config.family
  ];

  if (!roles) {
    throw new Error(
      `Unknown family type: ${config.family}`
    );
  }

  const total = roles.length + 2;

  const number = NUMBER_WORDS[
    total
  ];

  const hasChild = roles.some(
    (role) =>
      role === "grandson" ||
      role === "granddaughter"
  );

  if (total < 3 || total > 5) {
    throw new Error(
      `Invalid person count: ${preset.id}`
    );
  }

  if (
    config.ages.length !== total ||
    config.wardrobe.length !== total
  ) {
    throw new Error(
      `Invalid example configuration: ${preset.id}`
    );
  }

  if (
    config.ages[0] < 65 ||
    config.ages[1] < 65
  ) {
    throw new Error(
      `Missing elderly grandparents: ${preset.id}`
    );
  }

  const seat = preset.group_seat;

  if (!seat) {
    throw new Error(
      `Missing group seat: ${preset.id}`
    );
  }

  const paragraphs = [

    // 1. Family introduction
    buildIntroduction(total),

    // 2. Front row
    buildFrontRow(
      config,
      seat,
    ),

    // 3. Back row
    buildBackRow(
      config,
      seat,
    ),

    // 4. Layout relationships
    buildRelations(
      roles,
      seat,
    ),

    // 5. Exact person count
    [
      "Keep these exact positions.",

      `Include exactly ${number} people, with no additional people or duplicated individuals.`,

      "Every face must remain fully visible.",
    ].join(" "),

    // 6. Mongolian identity
    buildIdentity(total),

    // 7. Expressions
    buildExpressions(),

    // 8. Body proportions
    buildProportions(
      hasChild,
    ),

    // 9. Group focus
    buildFocus(),

    // 10. Traditional clothing
    buildTraditionalClothing(
      preset.id,
    ),

    // 11. Original scene prompt + framing
    buildScene(
      preset.internal_prompt,
      roles.length,
    ),

    // 12. Photographic quality
    buildPhotographicFinish(
      total,
    ),

    // 13. Output composition
    [
      "Horizontal landscape composition, 4:3 aspect ratio.",

      "No text, no logos, no watermark, no border, and no collage.",
    ].join(" "),
  ];

  return paragraphs
    .filter(Boolean)
    .join("\n\n");
}

// ============================================================
// GENERATE ALL EXAMPLE PROMPTS
// ============================================================

const results = presets.map(
  (preset) => {
    const config =
      EXAMPLE_CONFIG[preset.id];

    const examplePrompt =
      buildExampleOutputPrompt(
        preset
      );

    const personCount =
      FAMILY_TYPES[
        config.family
      ].length + 2;

    return {
      id: preset.id,

      name_mn: preset.name_mn,

      name_en: preset.name_en,

      person_count: personCount,

      group_seat: preset.group_seat,

      example_output_prompt:
        examplePrompt,
    };
  }
);

// ============================================================
// VALIDATION
// ============================================================

if (results.length !== 21) {
  throw new Error(
    `Expected 21 presets, received ${results.length}`
  );
}

const uniqueIds = new Set(
  results.map(
    (item) => item.id
  )
);

if (uniqueIds.size !== 21) {
  throw new Error(
    "Duplicate preset IDs detected."
  );
}

for (const item of results) {
  const prompt =
    item.example_output_prompt;

  if (
    /\bImage\s+\d+\b/i.test(prompt)
  ) {
    throw new Error(
      `Reference image dependency: ${item.id}`
    );
  }

  if (
    !prompt.includes(
      "Mongolian"
    )
  ) {
    throw new Error(
      `Missing Mongolian identity: ${item.id}`
    );
  }

  if (
    !prompt.includes(
      "grandfather"
    ) ||
    !prompt.includes(
      "grandmother"
    )
  ) {
    throw new Error(
      `Missing grandparents: ${item.id}`
    );
  }

  if (
    !prompt.includes(
      "4:3"
    )
  ) {
    throw new Error(
      `Missing aspect ratio: ${item.id}`
    );
  }
}

// ============================================================
// EXPORT INDIVIDUAL TXT FILES
// ============================================================

for (const item of results) {
  const filename =
    `${OUTPUT_DIRECTORY}/${item.id}.txt`;

  writeFileSync(
    filename,
    item.example_output_prompt,
    "utf8"
  );
}

// ============================================================
// EXPORT DATABASE UPDATE JSON
// ============================================================

const databaseUpdates = results.map(
  (item) => ({
    id: item.id,

    example_output_prompt:
      item.example_output_prompt,
  })
);

writeFileSync(
  `${OUTPUT_DIRECTORY}/family-example-prompts.json`,

  JSON.stringify(
    databaseUpdates,
    null,
    2
  ),

  "utf8"
);

// ============================================================
// EXPORT FULL MARKDOWN DOCUMENT
// ============================================================

const mdLines = [
  "# Family — Example Output Prompts",

  "",

  "> Reference-free AI image generation prompts for Mongolian family portraits.",

  "",

  `**Total presets:** ${results.length}`,

  "",

  "**Aspect ratio:** 4:3",

  "",

  "**People:** 3–5 Mongolian family members",

  "",

  "**Required people:** One elderly grandfather and one elderly grandmother",

  "",

  "---",

  "",

  "## Preset Overview",

  "",

  "| ID | Name MN | Name EN | People |",

  "|---|---|---|---:|",
];

for (const item of results) {
  mdLines.push(
    `| ${item.id} | ${item.name_mn} | ${item.name_en} | ${item.person_count} |`
  );
}

mdLines.push(
  "",
  "---",
  ""
);

for (const item of results) {
  mdLines.push(
    `## ${item.id} — ${item.name_mn}`,

    "",

    `**English name:** ${item.name_en}`,

    "",

    `**People:** ${item.person_count}`,

    "",

    `**Seat:** ${item.group_seat}`,

    "",

    "**Reference images:** None",

    "",

    "### Final Generation Prompt",

    "",

    "```text",

    item.example_output_prompt,

    "```",

    "",

    "---",

    ""
  );
}

writeFileSync(
  `${OUTPUT_DIRECTORY}/family-example-prompts.md`,

  mdLines.join("\n"),

  "utf8"
);

// ============================================================
// SUMMARY
// ============================================================

console.table(
  results.map((item) => ({
    id: item.id,

    name: item.name_mn,

    people: item.person_count,

    prompt_length:
      item.example_output_prompt.length,
  }))
);

console.log(
  `Successfully generated ${results.length} example prompts.`
);

console.log(
  `Output directory: ${OUTPUT_DIRECTORY}/`
);
```

---

# 6. Ажиллуулах заавар

Өмнө нь хадгалсан 1,678 мөртэй `family-presets.md` файл болон шинэ script-ээ нэг directory-д байрлуулна.

```text
project/
├── family-presets.md
└── generate-family-example-prompts.mjs
```

Terminal:

```bash
node generate-family-example-prompts.mjs
```

Дараах файлууд үүснэ.

```text
project/
│
├── family-presets.md
├── generate-family-example-prompts.mjs
│
└── family-example-prompts/
    │
    ├── fam-001.txt
    ├── fam-002.txt
    ├── fam-003.txt
    ├── fam-004.txt
    ├── fam-005.txt
    ├── fam-006.txt
    ├── fam-007.txt
    ├── fam-008.txt
    ├── fam-009.txt
    ├── fam-010.txt
    ├── fam-011.txt
    ├── fam-012.txt
    ├── fam-013.txt
    ├── fam-014.txt
    ├── fam-015.txt
    ├── fam-016.txt
    ├── fam-017.txt
    ├── fam-018.txt
    ├── fam-019.txt
    ├── fam-020.txt
    ├── fam-021.txt
    │
    ├── family-example-prompts.json
    └── family-example-prompts.md
```

### Файл бүрийн зориулалт

| Файл | Зориулалт |
|---|---|
| `fam-001.txt` — `fam-021.txt` | Image model-д шууд copy/paste хийх эцсийн prompt |
| `family-example-prompts.md` | Бүх 21 preset-ийн эцсийн prompt нэг document-д |
| `family-example-prompts.json` | Database-ийн `example_output_prompt` талбар шинэчлэх data |

---

# 7. Database-д хадгалах бүтэц

Үүсэх `family-example-prompts.json` дараах бүтэцтэй байна.

```json
[
  {
    "id": "fam-001",
    "example_output_prompt": "Create one photorealistic family portrait of exactly four Mongolian family members from Mongolia..."
  },
  {
    "id": "fam-002",
    "example_output_prompt": "Create one photorealistic family portrait of exactly five Mongolian family members from Mongolia..."
  },
  {
    "id": "fam-003",
    "example_output_prompt": "Create one photorealistic family portrait of exactly three Mongolian family members from Mongolia..."
  }
]
```

Энд зөвхөн бүтцийн жишээ харуулахын тулд prompt-ийг товчилсон. Script-ээр үүсэх JSON дотор бүтэн prompt хадгалагдана.

Таны database дээр:

```typescript
internal_prompt
```

болон

```typescript
example_output_prompt
```

хоёр тусдаа зориулалттай хэвээр үлдэнэ.

| Field | Зориулалт |
|---|---|
| `internal_prompt` | Хэрэглэгчийн upload зурагтай generation хийхэд |
| `example_output_prompt` | Reference зураггүйгээр preset-ийн сурталчилгааны зураг үүсгэхэд |
| `example_output` | Үүсгэсэн жишээ зургийн URL |
| `example_inputs` | Бодит reference ашигласан example байгаа үед |

**Анхаарах:** Reference зураггүй үүсгэсэн example output-ийг өмнөх гурван `example_inputs` зурагнаас үүссэн мэтээр хэрэглэгчдэд харуулахгүй байх нь зөв. `example_type: "single"` ашиглаад зөвхөн эцсийн зургийг харуулж болно.

---

# 8. Мэргэжлийн гэрэл зурагчны хувьд өгөх зөвлөгөө

Example зураг нь хэрэглэгчийн худалдан авах шийдвэрт шууд нөлөөлнө. Тиймээс дараах таван зүйлд онцгой анхаараарай.

### 1. Өвөө, эмээ үнэхээр настай харагдах

AI ихэвчлэн 70 настай хүн гэсэн ч хэт залуужуулж, арьсыг толигор болгодог. Үүнийг багасгахын тулд:

```text
The grandparents must look genuinely elderly, with
natural wrinkles, gray hair, and age-appropriate
facial features.

Do not artificially rejuvenate them or remove their
natural signs of aging.
```

гэсэн зааврыг бүх prompt-д оруулсан.

### 2. Монгол хүн гэдгийг тодорхой заах

```text
All five people are Mongolian individuals from Mongolia.
```

Зөвхөн `Asian family` гэж бичихээс илүү тодорхой.

### 3. Бүгд ижил царайтай болохоос сэргийлэх

```text
Give each person distinct and individually recognizable
facial characteristics.
```

### 4. Орчин нь хүнээс илүү анхаарал татахгүй байх

Хэрэглэгч preset сонгохдоо эхлээд:

- Хүний нүүр хэр бодитой байна?
- Өвөө, эмээ ямар харагдаж байна?
- Хүмүүсийн байрлал эвтэйхэн байна уу?
- Өөрийнх нь гэр бүл ийм зурагтай болбол ямар харагдах вэ?

гэдгийг анзаарна. Тиймээс байгаль, интерьер нь гоё байх боловч хүмүүс гол subject хэвээр байх хэрэгтэй.

### 5. Example зураг бүрийг хэд хэдэн удаа турших

Боломжтой бол:

- Preset бүрд 3 хувилбар
- Нийт 21 × 3 = 63 зураг
- Тэдгээрээс хамгийн сайн 21-ийг сонгох

гэсэн workflow ашиглахыг зөвлөж байна.

Мөн эцсийн `4:3` харьцааг зөвхөн prompt-д найдахгүйгээр image generation API-ийн дэмждэг output size тохиргоогоор давхар удирдаарай.

**Энэ solution-ийн гол давуу тал нь одоогийн production prompt builder-ээ огт өөрчлөх шаардлагагүй.** Example зураг үүсгэх тусдаа builder ажиллаж, preset-ийн анхны `internal_prompt`-ийг өөрчлөлгүй ашиглана.