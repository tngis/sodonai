Чиний одоогийн prompt builder-ийн суурь архитектур сайн байна. Ялангуяа **attachment order → imageNumber → layout reference** гэсэн single source of truth, preset болон layout-ийг салгасан шийдэл зөв.

Гэхдээ одоогийн builder нь хүн уншихад маш нарийн тодорхой боловч image generation model-д зориулсан prompt engineering талаасаа зарим хэсэгтээ хэтэрхий олон давхардсан заавартай, мөн layout inference дээр хэд хэдэн edge case байна.

Би үүнийг зөвхөн кодын refactor биш, **identity preservation, spatial accuracy, photographic realism, prompt efficiency** гэсэн дөрвөн үндсэн зорилготойгоор шинэчилнэ.

---

# 1. Одоогийн builder-ийн асуудлууд

| Асуудал | Одоогийн байдал | Шинэ шийдэл |
|---|---|---|
| Identity preservation | Layout-ийн дараа ерөнхий заавар өгдөг | Эхэнд нь identity binding тодорхойлох |
| Face mixing | Хүмүүсийн нүүр хоорондоо холилдохыг шууд хориглоогүй | Independent identity reference |
| Layout accuracy | Side name болон nearest seat-д хэт хамааралтай | Image-to-image spatial relationship |
| Asymmetric layout | Mirror position тооцоолж negative instruction өгдөг | Бодит байрлалыг шууд тодорхойлох |
| Duplicate positions | Олон хүн нэг seat-ийн ард оноогдож болно | Horizontal order + relative offset |
| Prompt length | Нэг шаардлагыг олон хэлбэрээр давтдаг | Semantic deduplication |
| Scene consistency | Preset-ийн эхний өгүүлбэрийг regex-ээр тасалдаг | Preset-ийг бүтнээр нь ашиглах |
| Clothing | Олон exclusion example ашигладаг | Positive wardrobe direction |
| Photorealism | Skin болон proportions дээр төвлөрсөн | Lighting, anatomy, depth, contact, integration |
| Expression | Тодорхойгүй | Natural portrait expression |
| Framing | Lap болон headroom | Balanced portrait composition |
| Scalability | ROW_SIDES хамгийн ихдээ 5 хүн | Dynamic fallback |
| Standing only | Заримдаа байхгүй seated row дурдагдана | Тусдаа composition logic |
| Solo portrait | Group layout-ийн логик давтагдана | Dedicated solo composition |

---

# 2. Шинэ prompt architecture

Миний санал болгох бүтэц:

```text
01. GENERATION TASK
    Хэдэн хүнтэй, ямар зураг үүсгэх вэ?

02. REFERENCE IDENTITY
    Image бүр хэний identity вэ?
    Юуг хадгалах вэ?
    Юуг reference-ээс хуулбарлахгүй вэ?

03. SUBJECT PLACEMENT
    Хэн хаана суух вэ?
    Хэн хэний ард зогсох вэ?
    Ямар дараалалтай вэ?

04. POSE AND EXPRESSION
    Харц, биеийн байрлал, нүүрний ил харагдах байдал.

05. WARDROBE
    Scene-д тохирсон хувцас.

06. CAMERA, ENVIRONMENT AND LIGHTING
    Preset internal prompt.

07. FRAMING AND PHYSICAL REALISM
    Crop, proportions, shadows, depth, photographic integration.
```

Энд гол зарчим нь:

> **Reference зураг нь хэн болохыг, layout нь хаана байрлахыг, preset нь ямар орчинд зураг авахыг тодорхойлно.**

Эдгээрийн аль нэг нь нөгөөгийнхөө үүргийг гүйцэтгэх ёсгүй.

---

# 3. Production-ready refactored prompt builder

Доорх хувилбар нь одоогийн `buildGroupGeneration()` public API болон existing import-уудыг хэвээр хадгалсан. Тиймээс одоогийн файлаа шууд солих боломжтой.

```ts
import "server-only";

import {
  GROUP_BACK_ROW_MAX_Y,
  type GroupLayout,
  type GroupPerson,
  type GroupScene,
} from "@/lib/group-layout";

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------

/**
 * Horizontal distance in normalized layout coordinates.
 * A standing person within this distance may be described
 * as directly behind a seated person.
 */
const COLUMN_TOLERANCE = 0.08;

/**
 * The central portion of a gap that qualifies as
 * "standing between two seated people".
 */
const GAP_MIDDLE = 0.4;

/**
 * Backward compatibility for presets created before group_seat.
 */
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

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

interface BuildGroupGenerationInput {
  layout: GroupLayout;
  uploadUrls: string[];
  scenePrompt: string;
  groupScene?: GroupScene | null;
}

interface GroupGenerationOutput {
  imageUrls: string[];
  prompt: string;
}

interface AttachedPerson extends GroupPerson {
  /**
   * 1-based index in the actual provider attachment list.
   */
  imageNumber: number;

  /**
   * Derived exclusively from the layout.
   */
  standing: boolean;
}

interface PortraitContext {
  people: AttachedPerson[];
  seated: AttachedPerson[];
  standing: AttachedPerson[];

  count: number;

  solo: boolean;
  pair: boolean;
  mixedRows: boolean;

  seat: string | null;
  scenePrompt: string;
}

type StandingPosition =
  | {
      kind: "direct";
      person: AttachedPerson;
    }
  | {
      kind: "between";
      left: AttachedPerson;
      right: AttachedPerson;
    }
  | {
      kind: "offset";
      person: AttachedPerson;
      direction: "left" | "right";
    };

// -----------------------------------------------------------------------------
// Text utilities
// -----------------------------------------------------------------------------

const numberWord = (n: number): string =>
  NUMBER_WORDS[n] ?? String(n);

const imageRef = (person: AttachedPerson): string =>
  `Image ${person.imageNumber}`;

const byX = (
  a: AttachedPerson,
  b: AttachedPerson,
): number =>
  a.x - b.x || a.imageNumber - b.imageNumber;

/**
 * Joins non-empty paragraphs.
 */
function paragraphs(
  ...items: Array<string | null | undefined | false>
): string {
  return items
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Joins non-empty sentences into one paragraph.
 */
function sentences(
  ...items: Array<string | null | undefined | false>
): string {
  return items
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(" ");
}

function section(
  title: string,
  content: string,
): string {
  return content.trim()
    ? `${title}:\n${content.trim()}`
    : "";
}

// -----------------------------------------------------------------------------
// Layout naming
// -----------------------------------------------------------------------------

const ROW_POSITIONS: Record<number, readonly string[]> = {
  2: ["Left", "Right"],

  3: ["Left", "Center", "Right"],

  4: [
    "Far left",
    "Center-left",
    "Center-right",
    "Far right",
  ],

  5: [
    "Far left",
    "Left",
    "Center",
    "Right",
    "Far right",
  ],
};

function horizontalZone(x: number): string {
  if (x < 0.2) return "Far left";
  if (x < 0.4) return "Left";
  if (x <= 0.6) return "Center";
  if (x <= 0.8) return "Right";

  return "Far right";
}

/**
 * A row uses relative left-to-right ordering.
 * A lone subject uses their actual horizontal zone.
 *
 * Supports arbitrary row sizes without hard-coded limits.
 */
function rowPosition(
  row: AttachedPerson[],
  index: number,
): string {
  if (row.length === 1) {
    return horizontalZone(row[index].x);
  }

  return (
    ROW_POSITIONS[row.length]?.[index] ??
    `Position ${index + 1} from the left`
  );
}

// -----------------------------------------------------------------------------
// Attachment resolution
// -----------------------------------------------------------------------------

/**
 * The attachment list is resolved first.
 * Every image reference in the prompt is derived from this exact list.
 */
function resolveAttachments(
  layout: GroupLayout,
  uploadUrls: string[],
): {
  people: AttachedPerson[];
  imageUrls: string[];
} {
  if (!layout.people.length) {
    throw new Error("Хамгийн багадаа нэг хүний зураг шаардлагатай.");
  }

  const imageUrls: string[] = [];
  const people: AttachedPerson[] = [];

  const personIds = new Set<GroupPerson["id"]>();

  for (const person of layout.people) {
    if (personIds.has(person.id)) {
      throw new Error(
        `Хүний ID давхардсан байна (${person.id}).`,
      );
    }

    personIds.add(person.id);

    if (
      !Number.isFinite(person.x) ||
      !Number.isFinite(person.y)
    ) {
      throw new Error(
        `Байрлалын координат буруу байна (${person.id}).`,
      );
    }

    if (
      !Number.isInteger(person.upload) ||
      person.upload < 0
    ) {
      throw new Error(
        `Зургийн индекс буруу байна (${person.id}).`,
      );
    }

    const url = uploadUrls[person.upload];

    if (!url?.trim()) {
      throw new Error(
        `Хүний зураг олдсонгүй (${person.id}).`,
      );
    }

    imageUrls.push(url);

    people.push({
      ...person,

      imageNumber: imageUrls.length,

      standing: person.y < GROUP_BACK_ROW_MAX_Y,
    });
  }

  return {
    people,
    imageUrls,
  };
}

// -----------------------------------------------------------------------------
// Portrait context
// -----------------------------------------------------------------------------

function createPortraitContext(
  people: AttachedPerson[],
  scenePrompt: string,
  setting: GroupScene,
): PortraitContext {
  const seated = people
    .filter((person) => !person.standing)
    .sort(byX);

  const standing = people
    .filter((person) => person.standing)
    .sort(byX);

  return {
    people,
    seated,
    standing,

    count: people.length,

    solo: people.length === 1,
    pair: people.length === 2,

    mixedRows:
      seated.length > 0 &&
      standing.length > 0,

    seat: setting.seat?.trim() || null,

    scenePrompt: scenePrompt.trim(),
  };
}

// -----------------------------------------------------------------------------
// Spatial reasoning
// -----------------------------------------------------------------------------

function nearestPerson(
  x: number,
  row: AttachedPerson[],
): AttachedPerson {
  if (!row.length) {
    throw new Error("Харьцуулах хүний байрлал олдсонгүй.");
  }

  return row.reduce((nearest, current) => {
    const currentDistance = Math.abs(current.x - x);
    const nearestDistance = Math.abs(nearest.x - x);

    return currentDistance < nearestDistance
      ? current
      : nearest;
  });
}

/**
 * Determines a standing person's position relative
 * to the actual seated subjects rather than abstract seat names.
 */
function resolveStandingPosition(
  person: AttachedPerson,
  seated: AttachedPerson[],
): StandingPosition {
  const nearest = nearestPerson(person.x, seated);

  const distance = Math.abs(person.x - nearest.x);

  if (distance < COLUMN_TOLERANCE) {
    return {
      kind: "direct",
      person: nearest,
    };
  }

  const left = [...seated]
    .reverse()
    .find((subject) => subject.x < person.x);

  const right = seated.find(
    (subject) => subject.x > person.x,
  );

  if (left && right) {
    const gap = right.x - left.x;

    if (gap > 0) {
      const relativeX = (person.x - left.x) / gap;
      const edge = (1 - GAP_MIDDLE) / 2;

      if (
        relativeX >= edge &&
        relativeX <= 1 - edge
      ) {
        return {
          kind: "between",
          left,
          right,
        };
      }
    }
  }

  return {
    kind: "offset",
    person: nearest,
    direction:
      person.x < nearest.x ? "left" : "right",
  };
}

/**
 * Prevents multiple standing subjects from being instructed
 * to occupy exactly the same direct-behind position.
 *
 * Multiple people may legitimately share a wide gap.
 */
function resolveStandingPositions(
  standing: AttachedPerson[],
  seated: AttachedPerson[],
): StandingPosition[] {
  const positions = standing.map((person) =>
    resolveStandingPosition(person, seated),
  );

  const directOwners = new Map<number, number>();

  positions.forEach((position, index) => {
    if (position.kind !== "direct") return;

    const anchor = position.person;
    const previousIndex = directOwners.get(
      anchor.imageNumber,
    );

    if (previousIndex === undefined) {
      directOwners.set(anchor.imageNumber, index);
      return;
    }

    const currentDistance = Math.abs(
      standing[index].x - anchor.x,
    );

    const previousDistance = Math.abs(
      standing[previousIndex].x - anchor.x,
    );

    if (currentDistance < previousDistance) {
      directOwners.set(anchor.imageNumber, index);
    }
  });

  return positions.map((position, index) => {
    if (position.kind !== "direct") {
      return position;
    }

    const ownerIndex = directOwners.get(
      position.person.imageNumber,
    );

    if (ownerIndex === undefined || ownerIndex === index) {
      return position;
    }

    return {
      kind: "offset",
      person: position.person,

      direction:
        index < ownerIndex ? "left" : "right",
    };
  });
}

function describeStandingPosition(
  position: StandingPosition,
): string {
  switch (position.kind) {
    case "direct":
      return [
        `standing directly behind ${imageRef(position.person)},`,
        "with the face clearly visible above them",
      ].join(" ");

    case "between":
      return [
        "standing behind and between",
        `${imageRef(position.left)} and ${imageRef(position.right)},`,
        "with the face visible in the gap above the seated row",
      ].join(" ");

    case "offset":
      return [
        `standing behind and to the ${position.direction}`,
        `of ${imageRef(position.person)}`,
      ].join(" ");
  }
}

// -----------------------------------------------------------------------------
// Prompt: generation task
// -----------------------------------------------------------------------------

function buildTask(ctx: PortraitContext): string {
  if (ctx.solo) {
    return [
      "Create one photorealistic portrait of the person in Image 1.",
      "The result should look like a genuine professional photograph.",
    ].join(" ");
  }

  return [
    `Create one photorealistic family portrait containing exactly ${numberWord(ctx.count)} people.`,
    "Include each reference person exactly once, with no additional people.",
    "The result should look like a single photograph taken together in the same place at the same moment.",
  ].join(" ");
}

// -----------------------------------------------------------------------------
// Prompt: identity preservation
// -----------------------------------------------------------------------------

function buildIdentity(ctx: PortraitContext): string {
  return section(
    "Identity",
    sentences(
      ctx.solo
        ? "Use Image 1 as the identity reference."
        : "Each image represents one distinct person. Match every face exclusively to its own reference image.",

      "Preserve recognizable facial geometry, eye shape and spacing, nose, lips, jawline, apparent age, complexion, hairstyle, and distinctive features.",

      "Retain natural facial asymmetry, individual skin texture, and existing prescription eyewear.",

      !ctx.solo &&
        "Keep identities distinct without blending, swapping, or averaging facial features.",

      "Adapt the reference pose, lighting, clothing, and background to the new portrait without changing who the person is.",
    ),
  );
}

// -----------------------------------------------------------------------------
// Prompt: solo layout
// -----------------------------------------------------------------------------

function buildSoloLayout(
  ctx: PortraitContext,
): string {
  const person = ctx.people[0];

  const zone = horizontalZone(person.x).toLowerCase();

  const placement =
    zone === "center"
      ? "near the center of the composition"
      : `toward the ${zone} of the composition`;

  const pose = person.standing
    ? ctx.seat
      ? `standing behind the ${ctx.seat}`
      : "standing naturally"
    : ctx.seat
      ? `seated naturally on the ${ctx.seat}`
      : "seated naturally";

  return section(
    "Subject placement",
    `Image 1 is ${pose}, ${placement}.`,
  );
}

// -----------------------------------------------------------------------------
// Prompt: seated row
// -----------------------------------------------------------------------------

function buildSeatedRow(
  ctx: PortraitContext,
): string {
  const { seated, seat } = ctx;

  if (!seated.length) return "";

  const furniture = seat
    ? ` on the ${seated.length > 1 ? "same " : ""}${seat}`
    : "";

  const heading = ctx.mixedRows
    ? "Front row"
    : "Seated arrangement";

  const arrangement =
    seated.length > 1
      ? `seated side by side${furniture}, from left to right`
      : `seated${furniture}`;

  const subjects = seated.map(
    (person, index) =>
      `- ${rowPosition(seated, index)}: ${imageRef(person)}.`,
  );

  return [
    `${heading} — ${arrangement}:`,
    ...subjects,
  ].join("\n");
}

// -----------------------------------------------------------------------------
// Prompt: standing row
// -----------------------------------------------------------------------------

function buildStandingRow(
  ctx: PortraitContext,
): string {
  const { standing, seated, seat } = ctx;

  if (!standing.length) return "";

  // Everyone is standing.
  if (!seated.length) {
    const furniture = seat
      ? ` behind the ${seat}`
      : "";

    return [
      `Standing arrangement${furniture}, from left to right:`,

      ...standing.map(
        (person, index) =>
          `- ${rowPosition(standing, index)}: ${imageRef(person)}.`,
      ),
    ].join("\n");
  }

  // Mixed seated and standing rows.
  const positions = resolveStandingPositions(
    standing,
    seated,
  );

  const heading =
    standing.length > 1
      ? "Back row — standing, from left to right:"
      : "Back row — standing:";

  const subjects = standing.map((person, index) => {
    const description = describeStandingPosition(
      positions[index],
    );

    return `- ${imageRef(person)}: ${description}.`;
  });

  return [
    heading,
    ...subjects,
  ].join("\n");
}

// -----------------------------------------------------------------------------
// Prompt: group layout
// -----------------------------------------------------------------------------

function buildGroupLayout(
  ctx: PortraitContext,
): string {
  const instructions = sentences(
    "All left and right directions are from the viewer's perspective.",

    "Preserve the specified positions and left-to-right order, including intentional asymmetry.",

    ctx.mixedRows &&
      "Keep the standing row close behind the seated row so the subjects form one cohesive group.",

    ctx.seated.length > 1 &&
      "Seat everyone in the front row on the same seating surface, with natural differences in body height.",
  );

  return section(
    "Subject placement",
    paragraphs(
      instructions,
      buildSeatedRow(ctx),
      buildStandingRow(ctx),
    ),
  );
}

function buildLayout(ctx: PortraitContext): string {
  return ctx.solo
    ? buildSoloLayout(ctx)
    : buildGroupLayout(ctx);
}

// -----------------------------------------------------------------------------
// Prompt: pose and expression
// -----------------------------------------------------------------------------

function buildPose(ctx: PortraitContext): string {
  return section(
    "Pose and expression",
    sentences(
      ctx.solo
        ? "Use a relaxed, natural portrait pose with the subject looking toward the camera."
        : "Have everyone look toward the camera with relaxed shoulders, comfortable posture, and subtle individual variations in pose.",

      "Use warm, natural expressions and gentle smiles without exaggerating facial features.",

      !ctx.solo &&
        "Keep faces fully visible and allow natural shoulder overlap without obscuring anyone's face.",

      ctx.seated.length > 0 &&
        "Let seated subjects rest their hands naturally on their laps or beside them.",

      ctx.standing.length > 0 &&
        "Give standing subjects relaxed, anatomically natural arm and hand positions.",
    ),
  );
}

// -----------------------------------------------------------------------------
// Prompt: wardrobe
// -----------------------------------------------------------------------------

function buildWardrobe(
  ctx: PortraitContext,
): string {
  return section(
    "Wardrobe",
    sentences(
      "Choose realistic, age-appropriate clothing suited to the setting, season, and level of formality.",

      "Retain reference clothing when it suits the scene. Otherwise, replace it with a suitable outfit, including when the original clothing is cropped or unclear.",

      !ctx.solo &&
        "Coordinate colors and fabrics across the group while keeping each outfit individually styled.",

      "Use believable fabric texture, natural folds, and a comfortable fit.",

      "Keep faces, hairstyles, and distinctive personal features unobstructed.",
    ),
  );
}

// -----------------------------------------------------------------------------
// Prompt: scene
// -----------------------------------------------------------------------------

function buildScene(ctx: PortraitContext): string {
  if (ctx.scenePrompt) {
    return section(
      "Camera, environment and lighting",
      ctx.scenePrompt,
    );
  }

  return section(
    "Camera, environment and lighting",
    [
      "Photograph the portrait with a level camera and natural portrait perspective.",
      "Use soft directional light, realistic colors, and an understated background.",
    ].join(" "),
  );
}

// -----------------------------------------------------------------------------
// Prompt: framing
// -----------------------------------------------------------------------------

function buildFraming(
  ctx: PortraitContext,
): string {
  const {
    seated,
    standing,
    seat,
    solo,
    mixedRows,
  } = ctx;

  const crop = (() => {
    if (mixedRows) {
      return [
        "Frame the group from the seated subjects' laps",
        "to just above the tallest standing subject's head.",
      ].join(" ");
    }

    if (seated.length) {
      return solo
        ? "Include the seated subject's lap and leave comfortable headroom."
        : "Include the seated subjects' laps and leave comfortable headroom above everyone.";
    }

    if (standing.length && seat) {
      return [
        "Include the upper portion of the",
        `${seat} in the foreground and leave comfortable headroom above the standing subjects.`,
      ].join(" ");
    }

    return solo
      ? "Use a balanced three-quarter portrait with comfortable headroom."
      : "Use a balanced three-quarter group portrait with comfortable headroom.";
  })();

  return section(
    "Framing",
    sentences(
      crop,

      solo
        ? "Keep the subject prominent while retaining enough of the environment to establish the setting."
        : "Keep the group prominent while retaining enough of the environment to establish the setting.",

      "Allow natural breathing room around the outer edges of the composition.",

      "Avoid cutting through faces, hands, or major joints.",
    ),
  );
}

// -----------------------------------------------------------------------------
// Prompt: photographic realism
// -----------------------------------------------------------------------------

function buildRealism(
  ctx: PortraitContext,
): string {
  return section(
    "Photographic realism",
    sentences(
      "Maintain anatomically believable head-to-body proportions, natural hands, and realistic posture.",

      !ctx.solo &&
        "Respect individual differences in age, build, height, and head size.",

      ctx.mixedRows &&
        "Use consistent perspective and believable depth between the seated and standing rows.",

      "Keep facial details sharp with natural skin texture and subtle imperfections.",

      "Match light direction, exposure, color temperature, contact shadows, and depth of field throughout the photograph.",

      !ctx.solo &&
        "Preserve individual skin tones under the same shared lighting.",

      "The final image should feel like an authentic camera photograph rather than a composite or heavily retouched portrait.",
    ),
  );
}

// -----------------------------------------------------------------------------
// Prompt composition
// -----------------------------------------------------------------------------

function composePrompt(
  ctx: PortraitContext,
): string {
  return paragraphs(
    buildTask(ctx),
    buildIdentity(ctx),
    buildLayout(ctx),
    buildPose(ctx),
    buildWardrobe(ctx),
    buildScene(ctx),
    buildFraming(ctx),
    buildRealism(ctx),
  );
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

export function buildGroupGeneration({
  layout,
  uploadUrls,
  scenePrompt,
  groupScene,
}: BuildGroupGenerationInput): GroupGenerationOutput {
  const { people, imageUrls } = resolveAttachments(
    layout,
    uploadUrls,
  );

  const context = createPortraitContext(
    people,
    scenePrompt,
    groupScene ?? LEGACY_SCENE,
  );

  return {
    imageUrls,
    prompt: composePrompt(context),
  };
}
```

---

# 4. Spatial positioning дээр хийсэн хамгийн чухал өөрчлөлт

Хуучин хувилбар дээр дараах layout-ийг авч үзье.

```text
      Image 3             Image 4
         🧍                  🧍

                    🪑
                  Image 1
```

Координат:

```ts
[
  { image: 1, x: 0.50, standing: false },
  { image: 3, x: 0.25, standing: true },
  { image: 4, x: 0.75, standing: true },
]
```

Хуучин `backSpotFor()`:

```ts
if (near.d < COLUMN_TOLERANCE || front.length < 2) {
  return behind(near.i);
}
```

Нэг хүн суусан учраас хоёуланг нь ижил байрлалд оноож байна.

```text
Back center: Image 3.
Back center: Image 4.
```

Энэ нь model-д хоёрдмол утгатай instruction болно.

Шинэ хувилбар:

```text
Front row — seated on the wooden bench:
- Center: Image 1.

Back row — standing, from left to right:
- Image 3: standing behind and to the left of Image 1.
- Image 4: standing behind and to the right of Image 1.
```

Илүү ойлгомжтой.

### Дөрвөн хүний жишээ

```text
          🧍          🧍
        Image 4     Image 2

          🪑          🪑
        Image 3     Image 1
```

Output:

```text
Front row — seated side by side on the same wooden bench,
from left to right:
- Left: Image 3.
- Right: Image 1.

Back row — standing, from left to right:
- Image 4: standing directly behind Image 3,
  with the face clearly visible above them.
- Image 2: standing directly behind Image 1,
  with the face clearly visible above them.
```

### Asymmetric layout

```text
        🧍
      Image 3

        🪑          🪑
      Image 1     Image 2
```

Output:

```text
Preserve the specified positions and left-to-right order,
including intentional asymmetry.

Front row — seated side by side on the same wooden bench,
from left to right:
- Left: Image 1.
- Right: Image 2.

Back row — standing:
- Image 3: standing directly behind Image 1,
  with the face clearly visible above them.
```

Энд заавал:

```text
Leave the back-right position empty.
```

гэж хэлэх шаардлагыг арилгасан.

Учир нь mirror position тооцоолох нь бүх layout дээр найдвартай биш. Ялангуяа ганц seated person, олон offset standing person, тэгш бус spacing дээр байхгүй байрлалыг өөрөө зохиож болно.

Шинэ хувилбар нь **байгаа хүмүүсийг бодит харьцангуй байрлалаар нь тодорхойлж байна.**

---

# 5. Preset internal prompt-ийг бас сайжруулах хэрэгтэй

Чиний одоогийн preset:

```text
Photograph the scene straight on with a level camera
and a natural 65mm portrait perspective...
```

Ерөнхийдөө сайн байна. Camera, lighting, environment гурав тодорхой байгаа.

Гэхдээ portrait generation-д зориулж дараах зүйлсийг нэмж сайжруулна:

- Background subject separation
- Portrait-safe composition
- Foreground obstruction control
- Consistent depth of field
- Fabric and skin-friendly lighting
- Highlight control
- Environmental scale
- Natural color rendering

## Improved preset — Summer Wildflower Valley

```text
Photograph the portrait straight on with a level camera and a natural 65mm portrait perspective, maintaining realistic facial proportions and gentle background compression.

Set the scene in a spacious summer valley surrounded by gently rolling green hills and distant blue mountains softened by subtle atmospheric haze. Fill the meadow with delicate wildflowers in soft pink, ivory white, butter yellow, and pale lavender.

Place a simple, weathered wooden bench with understated natural wood grain in the meadow. Let it feel naturally settled into the landscape rather than staged as a decorative prop.

Concentrate the densest wildflowers along the outer edges and lower foreground, creating soft layers of depth while keeping the central portrait area open and visually uncluttered. Keep foreground flowers below the main portrait area so they do not obscure faces or bodies.

Use warm late-afternoon sunlight coming from behind and slightly to camera right. Balance it with soft, broad open-sky illumination across the faces, preserving natural skin tones, clear eyes, and gentle facial shadows.

Create subtle golden rim light along hair and shoulders with controlled highlights, without harsh glare or distracting lens flare.

Keep the subjects clearly defined against a gently softened background. Use sufficient depth of field for every face to remain sharp while allowing the flowers, hills, and distant mountains to soften progressively with distance.

Render natural greens, delicate pastel flowers, warm sunlight, and realistic skin colors with restrained contrast and smooth highlight transitions.

The atmosphere is fresh, peaceful, sunlit, and softly romantic, with the understated elegance of professional outdoor family photography.
```

Database:

```ts
{
  group_seat: "weathered wooden bench",
  internal_prompt: "...",
}
```

Энэ preset дотор:

- Хэдэн хүн байх
- Хэн суух
- Хэн зогсох
- Хэн хэний хажууд байрлах
- Хүний нас
- Хүйс
- Нүүрний онцлог

зэрэг зүйлс орохгүй.

Эдгээр нь dynamic builder-ийн responsibility.

---

# 6. Identity preservation-ийг яагаад ингэж өөрчилсөн бэ?

Одоогийн:

```text
Use each person's own reference for facial structure,
apparent age, hairstyle, and complexion.
```

Муу биш. Гэхдээ олон reference зурагтай үед хамгийн түгээмэл асуудлууд:

- Нэг хүний нүд нөгөө хүнд очих
- Хоёр хүний нүүр хоорондоо төстэй болох
- Настай хүнийг залуужуулах
- Бүх хүнийг beauty filter-тэй болгох
- Нүүрний хэлбэрийг өөрчлөх
- Нэг гэр бүл учраас зориудаар төстэй болгох
- Өөр хүний үс, нүдний шил шилжих
- Бүгдэд ижил skin tone өгөх

Тиймээс identity block-ийг дараах байдлаар тусгаарласан:

```text
Each image represents one distinct person.

Match every face exclusively to its own reference image.

Preserve recognizable facial geometry, eye shape and spacing,
nose, lips, jawline, apparent age, complexion, hairstyle,
and distinctive features.

Retain natural facial asymmetry, individual skin texture,
and existing prescription eyewear.

Keep identities distinct without blending, swapping,
or averaging facial features.
```

Ялангуяа:

```text
Match every face exclusively to its own reference image.
```

болон

```text
Keep identities distinct without blending, swapping,
or averaging facial features.
```

гэсэн хоёр өгүүлбэр нь тусдаа зорилготой.

Эхнийх нь **reference binding**, дараагийнх нь **identity isolation**.

Мөн дараах prompt-уудыг ашиглах шаардлагагүй гэж үзэж байна.

```text
100% exact identical face
Perfectly identical
Absolutely unchanged
Pixel-perfect face
Exact same face no matter what
```

Ийм үгс нь identity-г баталгаажуулахгүй. Зарим model дээр reference-ийн гэрэл, өнцөг, expression-ийг хүртэл хэт хуулбарлахад нөлөөлж болно.

Харин бидний зорилго:

> Хуучин зураг дээрх нүүрийг тасдаж наах биш, тухайн хүнийг шинэ орчинд дахин зураг авсан мэт харагдуулах.

---

# 7. Clothing system-ийг дараагийн түвшинд гаргах

Одоогийн builder-ийн хувьд хамгийн их сайжруулах боломжтой хэсгүүдийн нэг нь clothing.

Одоо:

```text
Clothing must suit the scene's setting,
season, and formality.
```

гэсэн generic instruction-тэй.

Гэхдээ summer valley, luxury studio, traditional Mongolian portrait, Christmas portrait, wedding portrait зэрэг preset бүр дээр ялгаатай wardrobe art direction хэрэгтэй.

Тиймээс би урт хугацаандаа `GroupScene`-ийг дараах байдлаар өргөтгөхийг санал болгоно.

```ts
export interface GroupScene {
  seat: string | null;

  wardrobe?: {
    mode?: "adaptive" | "preserve" | "replace";

    style?: string;

    palette?: string[];

    materials?: string[];

    avoid?: string[];
  };

  expression?: "natural" | "warm" | "formal";

  mood?: string;
}
```

## Summer valley preset

```ts
const summerValleyScene: GroupScene = {
  seat: "weathered wooden bench",

  wardrobe: {
    mode: "adaptive",

    style:
      "Relaxed, elegant summer clothing with a timeless countryside portrait aesthetic.",

    palette: [
      "ivory",
      "warm beige",
      "soft sage green",
      "dusty blue",
      "muted blush",
    ],

    materials: [
      "linen",
      "light cotton",
      "soft natural fabrics",
    ],

    avoid: [
      "large logos",
      "bold graphics",
      "neon colors",
      "heavy winter clothing",
    ],
  },

  expression: "warm",

  mood: "Fresh, peaceful, romantic",
};
```

## Luxury studio preset

```ts
const luxuryStudioScene: GroupScene = {
  seat: "cream upholstered sofa",

  wardrobe: {
    mode: "adaptive",

    style:
      "Refined, understated formal clothing with timeless tailoring.",

    palette: [
      "cream",
      "charcoal",
      "navy",
      "champagne",
      "warm taupe",
    ],

    materials: [
      "fine wool",
      "silk",
      "matte satin",
      "structured cotton",
    ],

    avoid: [
      "sportswear",
      "large logos",
      "busy patterns",
    ],
  },

  expression: "formal",
};
```

## Mongolian traditional preset

```ts
const traditionalScene: GroupScene = {
  seat: "traditional carved wooden bench",

  wardrobe: {
    mode: "replace",

    style:
      "Authentic, age-appropriate Mongolian deel with traditional construction, elegant trims, and naturally fitted belts.",

    palette: [
      "deep navy",
      "burgundy",
      "emerald",
      "warm gold",
    ],

    materials: [
      "traditional silk",
      "woven brocade",
    ],
  },

  expression: "warm",
};
```

Ингэснээр preset бүр өөрийн гэсэн **art direction**-тай болно.

Дээр өгсөн үндсэн refactor нь энэ schema өөрчлөлтийг шаардахгүй. Энэ бол дараагийн шатны optional extension.

---

# 8. Миний санал болгох эцсийн database architecture

Prompt-ийг нэг том `internal_prompt` field-д бүгдийг нь хадгалах боломжтой ч цаашдаа preset олшрох тусам structured configuration илүү давуу талтай.

```ts
interface PortraitPreset {
  id: string;

  name: string;

  internal_prompt: string;

  group_seat: string | null;

  wardrobe_prompt?: string | null;

  expression_prompt?: string | null;

  framing_prompt?: string | null;

  lighting_prompt?: string | null;

  prompt_version?: number;
}
```

Жишээ:

```json
{
  "name": "Summer Wildflower Valley",
  "group_seat": "weathered wooden bench",
  "internal_prompt": "Set the portrait in a spacious summer valley...",
  "wardrobe_prompt": "Relaxed summer clothing in ivory, beige, sage green and muted pastel tones.",
  "expression_prompt": "Warm, relaxed expressions with gentle natural smiles.",
  "framing_prompt": null,
  "lighting_prompt": "Warm late-afternoon backlight from camera right with soft open-sky facial illumination.",
  "prompt_version": 2
}
```

Builder-ийн responsibility:

| Component | Source |
|---|---|
| Identity | Uploaded reference images |
| Person count | Layout |
| Image mapping | Attachment resolver |
| Seated / standing | Layout Y |
| Left / right | Layout X |
| Relative positioning | Spatial resolver |
| Furniture | Preset |
| Camera | Preset |
| Environment | Preset |
| Lighting | Preset |
| Wardrobe | Preset + reference |
| Expression | Preset + default |
| Anatomy | Global builder |
| Photographic consistency | Global builder |

---

# 9. Prompt quality-г бодитоор сайжруулах нэмэлт зөвлөгөө

### A. `8K`, `masterpiece` гэх мэт keyword-үүд нэмэх шаардлагагүй

```text
8K, UHD, masterpiece, best quality, ultra detailed,
award winning, insane details, hyper realistic
```

Оронд нь фотографийн бодит properties ашигла.

```text
Natural skin texture.
Controlled highlights.
Consistent contact shadows.
Realistic facial proportions.
Subtle background separation.
Sharp eyes.
Natural fabric folds.
```

Ялангуяа family portrait-д чанарыг илэрхийлсэн ерөнхий adjective-аас илүү бодит физик, гэрэл, камерын тодорхойлолт хэрэгтэй.

### B. Бүх хүний reference-ийг боломжтой бол нэг стандарттай болго

Prompt дангаараа бүх identity асуудлыг шийдвэрлэхгүй.

Reference боловсруулах pipeline:

```text
Original upload
      ↓
EXIF orientation correction
      ↓
Image quality validation
      ↓
Single-subject validation
      ↓
Face visibility check
      ↓
Conservative portrait crop
      ↓
Resolution normalization
      ↓
Provider attachment
```

Face crop хэт ойрхон байж болохгүй.

```text
Recommended reference:

        ┌───────────────┐
        │               │
        │     Hair      │
        │      👤       │
        │               │
        │   Shoulders   │
        │               │
        │  Upper chest  │
        └───────────────┘
```

Нүүр, үс, чих, эрүү, хүзүү, мөр зэрэг нь харагдаж байвал identity болон proportion хадгалахад илүү мэдээлэл өгнө.

### C. Layout accuracy хамгийн чухал бол visual layout reference ашигла

Text instruction нь нарийн координатыг 100% баталгаажуулахгүй.

Хэрэв ашиглаж байгаа image provider чинь олон зураг input болон composition reference дэмждэг бол layout-аас SVG/PNG guide үүсгэж болно.

```text
Reference 1 → Person identity
Reference 2 → Person identity
Reference 3 → Person identity
Reference 4 → Person identity
Reference 5 → Composition guide
```

Composition guide:

```text
┌────────────────────────────────┐
│                                │
│       (3)           (4)        │
│        │             │         │
│       /│\           /│\        │
│                                │
│       (1)           (2)        │
│       /│\           /│\        │
│    ┌──────────────────────┐    │
│    │        BENCH         │    │
│    └──────────────────────┘    │
│                                │
└────────────────────────────────┘
```

Prompt:

```text
Image 5 is a composition guide only.

Use it to determine subject placement, row assignment,
relative spacing, and seated versus standing positions.

The numbered figures correspond to Images 1 through 4.

Use Images 1 through 4 exclusively for personal identity.

Do not reproduce the guide's illustrations, numbers,
outlines, or graphic style in the final photograph.
```

Энэ тохиолдолд composition guide-ийг хүний тоонд оруулахгүй, person attachment-уудын дараа нэмэх хэрэгтэй. Мөн одоогийн identity block-ийн `Each image represents one distinct person` гэдгийг зөвхөн identity attachment-уудыг хамардаг болгож өөрчилнө.

Provider-ийн reference handling-аас шалтгаалах ч нарийн asymmetric layout дээр text-only prompt-оос илүү сайн ажиллах боломжтой.

---

# 10. Production-д оруулахын өмнөх test matrix

Шинэ builder-ийг дараах layout-уудаар шалгахыг зөвлөж байна.

| Test | Layout | Expected |
|---|---|---|
| 01 | 1 seated | Solo seated portrait |
| 02 | 1 standing | Solo standing portrait |
| 03 | 2 seated | Correct left/right |
| 04 | 2 standing | No imaginary seated row |
| 05 | 1 seated + 1 standing | Direct or offset relationship |
| 06 | 2 seated + 1 centered standing | Between two subjects |
| 07 | 2 seated + 1 left standing | Asymmetric placement |
| 08 | 1 seated + 2 standing | Left/right offsets |
| 09 | 2 seated + 2 standing | Correct column mapping |
| 10 | 3 seated + 2 standing | Correct gap mapping |
| 11 | 2 seated + 3 standing | Mixed anchor relationships |
| 12 | 5 seated | Correct full row order |
| 13 | All standing, seat null | No furniture instruction |
| 14 | All seated, seat null | No forced sofa |
| 15 | Shuffled upload order | Correct image binding |
| 16 | Missing upload | Explicit validation error |
| 17 | Empty layout | Explicit validation error |
| 18 | Duplicate person ID | Explicit validation error |

Би дээрх кодыг чиний project дээр compile болон provider generation test хийгээгүй тул production-д оруулахаас өмнө эдгээр case-аар A/B test хийх хэрэгтэй. Мөн structured section-үүд нэмсэн учраас шинэ prompt бүх layout дээр заавал богино болно гэсэн үг биш; үр дүнг token count болон generation quality хоёроор нь хэмжээрэй.

---

## Миний эцсийн санал

Чиний product-ийн хувьд хамгийн чухал priority бол:

```text
P0 — Correct identity
P0 — Correct number of people
P0 — Correct image-to-person mapping

P1 — Correct seating and standing
P1 — Correct left-to-right order
P1 — Recognizable facial features

P2 — Natural proportions
P2 — Consistent lighting
P2 — Realistic photographic integration

P3 — Wardrobe
P3 — Expression
P3 — Background aesthetics
P3 — Artistic details
```

**Сайхан background-тай боловч нүүр нь өөрчлөгдсөн зураг бол амжилттай generation биш.**

Тиймээс энэ refactor-ийн хамгийн чухал өөрчлөлт нь илүү олон гоё үг нэмсэнд биш, харин **identity, layout, scene, wardrobe, photography гэсэн тусдаа responsibility бүхий deterministic prompt builder** болгосонд байгаа юм.