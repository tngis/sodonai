````markdown
# Family Portrait — AI Preset Collection

> Монгол хэрэглэгчдэд зориулсан AI гэр бүлийн хөрөг зургийн preset collection.
> Professional photography direction, environment design, lighting and AI image generation prompts.

---

## 1. General Information

| Property | Value |
|---|---|
| Category ID | cat-family |
| Total New Presets | 20 |
| Preset ID Range | fam-002 — fam-021 |
| AI Model | gpt-image-2.6-sunburst |
| Output Ratio | 4:3 |
| Minimum Uploads | 2 |
| Maximum Uploads | 5 |
| Price | 8,900 MNT |
| Generation Time | 1–2 min |
| Steps | 1 |
| Example Type | single |
| Prompt Language | English |
| Display Language | Mongolian / English |

---

## 2. Table of Contents

- [Preset Overview](#3-preset-overview)
- [Shared Configuration](#4-shared-configuration)
- [Apartment Interiors](#5-apartment-interiors)
- [Mongolian Nature](#6-mongolian-nature)
- [Traditional Mongolian Ger](#7-traditional-mongolian-ger)
- [Professional Studios](#8-professional-studios)
- [Seasonal & Lifestyle](#9-seasonal--lifestyle)
- [Prompt Engineering Guidelines](#10-prompt-engineering-guidelines)
- [Prompt Builder Improvements](#11-prompt-builder-improvements)
- [JSON Generator](#12-json-generator)
- [Future Premium Presets](#13-future-premium-presets)
- [Recommended Launch Order](#14-recommended-launch-order)
- [Quality Assurance Checklist](#15-quality-assurance-checklist)

---

# 3. Preset Overview

## 3.1. Apartment Interiors

| ID | Name MN | Name EN | Style |
|---|---|---|---|
| fam-002 | Цагаан интерьер | Bright Scandinavian Home | Scandinavian |
| fam-003 | Дулаахан гэр | Warm Japandi Home | Japandi |
| fam-004 | Тансаг зочны өрөө | Luxury Living Room | Modern Luxury |

## 3.2. Mongolian Nature

| ID | Name MN | Name EN | Style |
|---|---|---|---|
| fam-005 | Цэцэгт хөндий | Wildflower Valley | Summer Meadow |
| fam-006 | Монголын тал нутаг | Endless Mongolian Steppe | Mongolian Landscape |
| fam-007 | Хангайн уулс | Khangai Mountain Retreat | Mountain Landscape |
| fam-008 | Хөвсгөлийн эрэг | Khuvsgul Lakeside | Summer Lakeside |
| fam-009 | Говийн нар жаргалт | Gobi Golden Sunset | Golden Desert |

## 3.3. Traditional Mongolian Ger

| ID | Name MN | Name EN | Style |
|---|---|---|---|
| fam-010 | Тооноор тусах наран | Sunlight Through the Toono | Traditional Ger |
| fam-011 | Цагаан эсгий гэр | White Felt Ger | Minimal Ger |
| fam-012 | Алтан хээтэй хоймор | Golden Heritage Ger | Luxury Heritage |

## 3.4. Professional Studios

| ID | Name MN | Name EN | Style |
|---|---|---|---|
| fam-013 | Цагаан студи | Pure White Studio | High-Key |
| fam-014 | Сонгодог хөрөг | Classic Fine Art Portrait | Dark Fine Art |
| fam-015 | Зөөлөн бор студи | Timeless Beige Studio | Timeless Beige |
| fam-016 | Пастель студи | Modern Pastel Studio | Modern Editorial |

## 3.5. Seasonal & Lifestyle

| ID | Name MN | Name EN | Style |
|---|---|---|---|
| fam-017 | Намрын хусан ой | Golden Birch Forest | Autumn |
| fam-018 | Цаст өвөл | Winter Wonderland | Winter |
| fam-019 | Хаврын цэцэрлэг | Spring Blossom Garden | Spring |
| fam-020 | Шинэ жилийн дурсамж | New Year Family Memories | Holiday |
| fam-021 | Сонгодог номын сан | Heritage Library Portrait | Heritage Luxury |

---

# 4. Shared Configuration

Бүх preset дараах үндсэн тохиргоог ашиглана.

```javascript
const EXAMPLE_BASE_URL =
  "https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev";

const FAMILY_DEFAULTS = {
  category_id: "cat-family",
  output_ratio: "4:3",
  steps: 1,
  price_mnt: 8900,
  eta_min: "1–2",

  warnings_mn: [
    "Нүүр царай тод, гэрэлтүүлэг сайтай зураг оруулна уу.",
    "Хүн бүрийн зургийг тусад нь оруулна уу.",
    "Арын орчин жишээ зурагтай яг адилгүй байж болно.",
    "AI үр дүн бодит зурагтай 100% ижил биш байж болно."
  ],

  // NOT NULL column: fam-001's example as a placeholder until a real one exists.
  example_output: `${EXAMPLE_BASE_URL}/e23d8d6c-6a58-465a-ae14-a28c46867994.png`,

  example_inputs: [
    `${EXAMPLE_BASE_URL}/69dab438-73a7-4bd8-9e16-f6b5d06ba7ff.png`,
    `${EXAMPLE_BASE_URL}/2335292f-8441-4236-a0bf-5f83bbb8f8c9.png`,
    `${EXAMPLE_BASE_URL}/faf49e0c-71ac-442b-acdd-a3da96ae2354.png`
  ],

  options: null,
  required_uploads: null,
  created_at: new Date().toISOString(),
  ai_model: "gpt-image-2.6-sunburst",
  is_active: false,
  required_min: 2,
  required_max: 5,
  example_type: "single",
  example_before: null,
  example_output_prompt: null,
  public_discount_pct: 0
};
```

## Configuration Notes

- `example_output` — Багана `NOT NULL` тул эхлээд fam-001-ийн зургийг түр тавьсан. Example зураг үүсгэсний дараа солино.
- `is_active` — Example зураг шалгагдах хүртэл `false`.
- `group_seat` — Англи хэл дээрх суудлын нэр.
- `internal_prompt` — Зөвхөн environment, camera, lighting, style.
- `sort_order` — Preset харуулах дараалал.
- `created_at` — JSON үүсгэх үеийн огноо.
- `required_max` — 5. Group-layout flow нийт 5 хүнээс илүүг авдаггүй (`GROUP_LAYOUT_MAX_PEOPLE`).

---

# 5. Apartment Interiors

## 5.1. fam-002 — Цагаан интерьер

### Photography Direction

| Property | Value |
|---|---|
| Style | Bright Scandinavian |
| Lens | 50mm |
| Lighting | Diffused window daylight |
| Color Palette | Ivory, White, Pale Oak |
| Mood | Clean, Airy, Peaceful |
| Seat | Sofa |

### Preset Data

```json
{
  "id": "fam-002",
  "name_mn": "Цагаан интерьер",
  "name_en": "Bright Scandinavian Home",
  "description_mn": "Цэлгэр цагаан интерьер, зөөлөн нарны гэрэлтэй орчин үеийн гэр бүлийн хөрөг.",
  "description_en": "A bright family portrait in an airy Scandinavian apartment filled with soft daylight.",
  "group_seat": "sofa",
  "sort_order": 2,
  "internal_prompt": "Photograph the sofa straight on with a level camera and a natural 50mm full-frame perspective. Set the portrait in a spacious Scandinavian apartment with warm white walls, an ivory linen sofa, pale oak flooring, and tall windows covered with sheer white curtains. Introduce a small amount of muted greenery near the outer edge of the room. Use broad diffused daylight from camera left with gentle reflected fill from the white walls. Preserve detail in the bright curtains and upholstery rather than blowing them out. Keep the background airy, uncluttered, and slightly softer than the subjects. Use a clean editorial photography finish with neutral skin tones and soft natural shadows."
}
```

---

## 5.2. fam-003 — Дулаахан гэр

### Photography Direction

| Property | Value |
|---|---|
| Style | Japandi |
| Lens | 50mm |
| Lighting | Soft window light |
| Color Palette | Beige, Brown, Cream |
| Mood | Cozy, Warm, Natural |
| Seat | Sofa |

### Preset Data

```json
{
  "id": "fam-003",
  "name_mn": "Дулаахан гэр",
  "name_en": "Warm Japandi Home",
  "description_mn": "Модон интерьер, шаргал өнгийн буйдантай дулаахан, тухтай гэр бүлийн зураг.",
  "description_en": "A cozy family portrait in a warm Japandi living room with natural wood and soft beige textures.",
  "group_seat": "sofa",
  "sort_order": 3,
  "internal_prompt": "Photograph the sofa from directly in front with a level camera and a natural 50mm portrait perspective. Create a welcoming Japandi living room with a textured oatmeal linen sofa, light oak wall panels, warm plaster walls, and understated handmade ceramics on a distant shelf. Add a softly illuminated floor lamp near the edge of the composition. Use a large window as the main light source from camera right, softened by linen curtains, with subtle fill from the opposite side. Let the furnishings carry the warm brown and beige color palette while keeping facial illumination neutral. Preserve realistic fabric textures, gentle shadow transitions, and the relaxed atmosphere of a professionally photographed home."
}
```

---

## 5.3. fam-004 — Тансаг зочны өрөө

### Photography Direction

| Property | Value |
|---|---|
| Style | Contemporary Luxury |
| Lens | 55mm |
| Lighting | Diffused window and architectural lighting |
| Color Palette | Champagne, Taupe, Cream, Gold |
| Mood | Elegant, Premium, Sophisticated |
| Seat | Sofa |

### Preset Data

```json
{
  "id": "fam-004",
  "name_mn": "Тансаг зочны өрөө",
  "name_en": "Luxury Living Room",
  "description_mn": "Тансаг зэрэглэлийн интерьер, гоёмсог буйдан, зөөлөн гэрэлтүүлэгтэй гэр бүлийн хөрөг.",
  "description_en": "An elegant family portrait in a luxurious contemporary living room with refined architectural details.",
  "group_seat": "sofa",
  "sort_order": 4,
  "internal_prompt": "Photograph the sofa straight on using a level camera and a flattering 55mm full-frame perspective. Set the scene in a spacious contemporary luxury apartment with a pale taupe upholstered sofa, cream stone wall panels, slim brushed brass accents, and full-height champagne curtains. Include a softly blurred contemporary pendant light in the distant background and subtle architectural lighting along the walls. Use a large diffused window light from camera left with controlled frontal fill. Keep reflections understated and prevent strong yellow color casts on skin. Maintain restrained contrast, realistic premium material textures, and the polished appearance of an upscale interior portrait photographed for a luxury lifestyle magazine."
}
```

---

# 6. Mongolian Nature

## 6.1. fam-005 — Цэцэгт хөндий

### Photography Direction

| Property | Value |
|---|---|
| Style | Romantic Outdoor |
| Lens | 65mm |
| Lighting | Late afternoon backlight |
| Color Palette | Pink, Lavender, Green, White |
| Mood | Fresh, Romantic, Dreamy |
| Seat | Weathered Wooden Bench |

### Preset Data

```json
{
  "id": "fam-005",
  "name_mn": "Цэцэгт хөндий",
  "name_en": "Wildflower Valley",
  "description_mn": "Өнгө өнгийн зэрлэг цэцэгс дэлгэрсэн ногоон хөндийд авахуулсан мэт гэр бүлийн зураг.",
  "description_en": "A dreamy outdoor family portrait surrounded by colorful wildflowers and rolling green hills.",
  "group_seat": "weathered wooden bench",
  "sort_order": 5,
  "internal_prompt": "Photograph the portrait straight on with a level camera and a natural 65mm portrait perspective, maintaining realistic facial proportions and gentle background compression. Set the scene in a spacious summer valley surrounded by gently rolling green hills and distant blue mountains softened by subtle atmospheric haze. Fill the meadow with delicate wildflowers in soft pink, ivory white, butter yellow, and pale lavender. Place a simple, weathered wooden bench with understated natural wood grain in the meadow. Let it feel naturally settled into the landscape rather than staged as a decorative prop. Concentrate the densest wildflowers along the outer edges and lower foreground, creating soft layers of depth while keeping the central portrait area open and visually uncluttered. Keep foreground flowers below the main portrait area so they do not obscure faces or bodies. Use warm late-afternoon sunlight coming from behind and slightly to camera right. Balance it with soft, broad open-sky illumination across the faces, preserving natural skin tones, clear eyes, and gentle facial shadows. Create subtle golden rim light along hair and shoulders with controlled highlights, without harsh glare or distracting lens flare. Keep the subjects clearly defined against a gently softened background. Use sufficient depth of field for every face to remain sharp while allowing the flowers, hills, and distant mountains to soften progressively with distance. Render natural greens, delicate pastel flowers, warm sunlight, and realistic skin colors with restrained contrast and smooth highlight transitions. The atmosphere is fresh, peaceful, sunlit, and softly romantic, with the understated elegance of professional outdoor family photography."
}
```

---

## 6.2. fam-006 — Монголын тал нутаг

### Photography Direction

| Property | Value |
|---|---|
| Style | Mongolian Landscape |
| Lens | 55mm |
| Lighting | Soft afternoon sunlight |
| Color Palette | Natural Green, Sky Blue |
| Mood | Spacious, Peaceful, Authentic |
| Seat | Simple Wooden Bench |

### Preset Data

```json
{
  "id": "fam-006",
  "name_mn": "Монголын тал нутаг",
  "name_en": "Endless Mongolian Steppe",
  "description_mn": "Уудам хөх тэнгэр, ногоон тал нутаг, алсын уулстай Монгол ахуйг мэдрүүлэх гэр бүлийн хөрөг.",
  "description_en": "A timeless family portrait against the vast green Mongolian steppe beneath an expansive blue sky.",
  "group_seat": "simple wooden bench",
  "sort_order": 6,
  "internal_prompt": "Photograph the scene straight on with a level camera and a natural 55mm full-frame perspective. Create an authentic Mongolian summer steppe with expansive green grasslands, gentle rolling hills, and distant blue-gray mountain ridges beneath a clear blue sky with scattered white clouds. Use an understated natural wooden bench with a matte finish. Let fine grass textures and subtle variations in green convey the scale of the open landscape. Keep the distant horizon clear of the faces. Use soft afternoon sunlight from camera left, balanced by broad skylight fill. Preserve realistic grass colors, crisp atmospheric depth, and natural skin illumination without strong green reflections. Let the landscape feel spacious, peaceful, and unmistakably Mongolian."
}
```

---

## 6.3. fam-007 — Хангайн уулс

### Photography Direction

| Property | Value |
|---|---|
| Style | Mountain Landscape |
| Lens | 70mm |
| Lighting | Open shade with warm rim light |
| Color Palette | Forest Green, Blue, Natural Wood |
| Mood | Peaceful, Scenic, Natural |
| Seat | Natural Timber Bench |

### Preset Data

```json
{
  "id": "fam-007",
  "name_mn": "Хангайн уулс",
  "name_en": "Khangai Mountain Retreat",
  "description_mn": "Ногоон уулс, шинэсний ой, цэнгэг байгаль дунд авахуулсан мэт гэр бүлийн дурсгалын зураг.",
  "description_en": "A scenic family portrait among the lush mountain valleys and larch forests of the Mongolian Khangai.",
  "group_seat": "natural timber bench",
  "sort_order": 7,
  "internal_prompt": "Photograph the scene straight on using a level camera and a moderately compressed 70mm portrait perspective. Set the portrait in a lush summer valley in the Mongolian Khangai mountains. Include layered green mountain slopes, patches of Siberian larch forest, a distant winding stream, and softly hazed peaks. Use a broad natural timber bench with realistic wood grain and understated construction. Place the scene in open shade near the edge of a meadow, with soft daylight from the open sky and a subtle warm highlight from the sun behind the trees. Preserve depth between the meadow, forest, and distant mountains. Keep the landscape recognizable but slightly softer than the portrait, with rich natural greens and balanced highlights."
}
```

---

## 6.4. fam-008 — Хөвсгөлийн эрэг

### Photography Direction

| Property | Value |
|---|---|
| Style | Summer Lakeside |
| Lens | 60mm |
| Lighting | Diffused summer daylight |
| Color Palette | Turquoise, Blue, Pine Green |
| Mood | Refreshing, Bright, Relaxed |
| Seat | Wooden Lakeside Bench |

### Preset Data

```json
{
  "id": "fam-008",
  "name_mn": "Хөвсгөлийн эрэг",
  "name_en": "Khuvsgul Lakeside",
  "description_mn": "Хөвсгөл нуурын цэнгэг цэнхэр ус, модот уулсын дэргэдэх зуны дурсамж.",
  "description_en": "A refreshing summer family portrait beside the clear blue waters of Lake Khuvsgul.",
  "group_seat": "wooden lakeside bench",
  "sort_order": 8,
  "internal_prompt": "Photograph the lakeside scene straight on with a level camera and a natural 60mm portrait perspective. Set the portrait on the peaceful shore of Lake Khuvsgul in northern Mongolia. Include clear turquoise-blue water near the shore, deeper blue water in the distance, forested mountain slopes, and a pale summer sky. Use a simple wooden lakeside bench on a dry grassy shoreline above the water. Frame the outer edges of the background with a few softly blurred larch branches. Use bright but diffused summer daylight from camera left with gentle reflected light from the lake. Control the brightness of water reflections and avoid blue or green casts on skin. Create clean, refreshing colors and the natural clarity of high-end outdoor travel photography."
}
```

---

## 6.5. fam-009 — Говийн нар жаргалт

### Photography Direction

| Property | Value |
|---|---|
| Style | Cinematic Desert |
| Lens | 75mm |
| Lighting | Golden hour backlight |
| Color Palette | Gold, Amber, Sand, Earth Brown |
| Mood | Cinematic, Warm, Majestic |
| Seat | Low Wooden Bench |

### Preset Data

```json
{
  "id": "fam-009",
  "name_mn": "Говийн нар жаргалт",
  "name_en": "Gobi Golden Sunset",
  "description_mn": "Говийн алтан шаргал манхан, нар жаргах үеийн дулаахан туяатай уран сайхны гэр бүлийн хөрөг.",
  "description_en": "A cinematic family portrait among golden Gobi sand dunes illuminated by the setting sun.",
  "group_seat": "low wooden bench",
  "sort_order": 9,
  "internal_prompt": "Photograph the scene straight on with a level camera and a gently compressed 75mm portrait perspective. Set the portrait among the sweeping golden sand dunes of the Mongolian Gobi Desert during the final hour before sunset. Use a simple low wooden bench in a muted sandy brown finish, resting firmly on a flat patch of sand. Include layered dune ridges, delicate wind-shaped sand textures, and distant rocky mountains fading into warm atmospheric haze. Position the low sun behind the subjects and outside the frame to create a subtle golden rim light. Use soft neutral reflected fill across the faces. Preserve detail in the bright sand and sky, with restrained amber highlights, soft earthy shadows, and a cinematic but believable photographic finish."
}
```

---

# 7. Traditional Mongolian Ger

Монгол гэрийн preset-үүдийн үндсэн зорилго нь монгол гэрийн архитектур, уламжлалт эдлэл, тооноор тусах байгалийн гэрлийг бодитой дүрслэх явдал юм.

## Architecture Keywords

- Authentic Mongolian ger
- Circular wooden toono roof crown
- Radiating wooden uni roof poles
- Traditional wooden lattice walls
- Northern honor area — khoimor
- White felt lining
- Traditional Mongolian geometric ornaments
- Hand-painted wooden furniture

## Lighting Principles

- Тооноор тусах нарны гэрлийг орчны эффект болгон ашиглана.
- Нүүрэнд шууд хурц нар тусгахгүй.
- Цагаан эсгийнээс ойсон гэрлийг fill light болгон ашиглана.
- Хаалганы талаас зөөлөн гэрэлтүүлэг нэмнэ.
- Улаан, шар өнгө хүний арьсны өнгөнд хэт нөлөөлөхгүй.
- Гэрийн багана, тавилга хүний нүүрийг халхлахгүй.
- Тооно харуулахын тулд хүний биеийн харьцааг гажуудуулахгүй.

---

## 7.1. fam-010 — Тооноор тусах наран

### Photography Direction

| Property | Value |
|---|---|
| Style | Traditional Mongolian Ger |
| Lens | 40mm |
| Lighting | Toono sunlight with reflected fill |
| Color Palette | Orange, Vermilion, Ivory |
| Mood | Authentic, Warm, Nostalgic |
| Seat | Painted Wooden Bench |

### Preset Data

```json
{
  "id": "fam-010",
  "name_mn": "Тооноор тусах наран",
  "name_en": "Sunlight Through the Toono",
  "description_mn": "Монгол гэрийн хойморт тооноор тусах нарны зөөлөн туяатай үндэсний хэв маягийн хөрөг.",
  "description_en": "A traditional Mongolian family portrait illuminated by sunlight entering through the ger's central roof opening.",
  "group_seat": "painted wooden bench",
  "sort_order": 10,
  "internal_prompt": "Photograph the interior straight on from the entrance side of a spacious Mongolian ger with a level camera and a natural 40mm full-frame perspective. Set the portrait in the northern honor area, the khoimor, with a traditional painted wooden bench, authentic orange-red furniture, restrained Mongolian ornamental patterns, and white felt lining. Include a glimpse of the circular wooden toono roof crown and radiating painted uni roof poles in the upper background where framing allows. Let a soft shaft of sunlight enter through the open toono and fall diagonally onto the nearby felt wall and wooden floor. Keep the direct beam away from the faces. Use broad diffused daylight reflected from the white felt to illuminate the portrait evenly. Preserve the authentic circular architecture, handcrafted woodwork, and warm cultural atmosphere without excessive decoration."
}
```

---

## 7.2. fam-011 — Цагаан эсгий гэр

### Photography Direction

| Property | Value |
|---|---|
| Style | Minimal Mongolian Ger |
| Lens | 40mm |
| Lighting | Soft overhead daylight |
| Color Palette | White, Ivory, Honey Wood |
| Mood | Clean, Peaceful, Natural |
| Seat | Natural Wooden Bench |

### Preset Data

```json
{
  "id": "fam-011",
  "name_mn": "Цагаан эсгий гэр",
  "name_en": "White Felt Ger",
  "description_mn": "Цагаан эсгий, байгалийн модон хийц, тооноос тусах зөөлөн гэрэлтэй цэвэрхэн монгол гэрийн хөрөг.",
  "description_en": "A bright and peaceful Mongolian ger interior with white felt, natural wood, and soft overhead daylight.",
  "group_seat": "natural wooden bench",
  "sort_order": 11,
  "internal_prompt": "Photograph the interior straight on using a level camera and a natural 40mm full-frame perspective with minimal edge distortion. Create a bright, spacious Mongolian ger interior with clean ivory felt lining, pale natural wooden lattice walls, and honey-colored roof poles converging toward a circular wooden toono. Use a simple natural wooden bench with a plain cream wool seat covering. Add subtle traditional woven textile details near the outer edges of the interior. Let abundant diffused daylight enter through the open toono and reflect softly from the white felt walls, supplemented by gentle frontal daylight from the entrance. Maintain visible texture in the white felt and soft definition in the wood grain. Keep the palette light, neutral, and elegant, with an authentic Mongolian architectural character."
}
```

---

## 7.3. fam-012 — Алтан хээтэй хоймор

### Photography Direction

| Property | Value |
|---|---|
| Style | Heritage Luxury |
| Lens | 45mm |
| Lighting | Directional toono light and frontal fill |
| Color Palette | Vermilion, Gold, Burgundy, Ivory |
| Mood | Dignified, Traditional, Premium |
| Seat | Ornately Painted Wooden Bench |

### Preset Data

```json
{
  "id": "fam-012",
  "name_mn": "Алтан хээтэй хоймор",
  "name_en": "Golden Heritage Ger",
  "description_mn": "Уламжлалт монгол хээ угалз, ур хийцтэй модон тавилга бүхий тансаг хоймрын хөрөг.",
  "description_en": "A distinguished heritage family portrait in an elegantly decorated traditional Mongolian ger.",
  "group_seat": "ornately painted wooden bench",
  "sort_order": 12,
  "internal_prompt": "Photograph the honor area of a large traditional Mongolian ger straight on with a level camera and a natural 45mm portrait perspective. Create a carefully maintained heritage interior with an ornately painted wooden bench, deep vermilion furniture, restrained gold detailing, and authentic repeating Mongolian geometric motifs. Include rich burgundy woven textiles, a traditional painted storage chest, white felt walls, and finely decorated wooden roof poles. Keep the area immediately behind the faces simple and visually quiet. Allow a narrow diagonal beam of afternoon sunlight from the toono to illuminate a section of the painted furniture and reveal its handcrafted texture. Use soft frontal daylight and reflected fill as the main portrait illumination. Balance the rich reds and golds with neutral skin tones, controlled highlights, and a dignified photographic atmosphere."
}
```

---

# 8. Professional Studios

## 8.1. fam-013 — Цагаан студи

### Photography Direction

| Property | Value |
|---|---|
| Style | High-Key Commercial |
| Lens | 70mm |
| Lighting | Large Octabox and fill light |
| Color Palette | White, Off-white |
| Mood | Clean, Bright, Professional |
| Seat | White Upholstered Bench |

### Preset Data

```json
{
  "id": "fam-013",
  "name_mn": "Цагаан студи",
  "name_en": "Pure White Studio",
  "description_mn": "Цагаан фон, жигд зөөлөн гэрэлтүүлэгтэй мэргэжлийн студийн цэвэрхэн хөрөг зураг.",
  "description_en": "A clean professional studio portrait with a seamless white background and soft high-key lighting.",
  "group_seat": "white upholstered bench",
  "sort_order": 13,
  "internal_prompt": "Photograph the portrait straight on with a level studio camera and a flattering 70mm full-frame perspective. Use a professional seamless white cyclorama studio with a minimalist white upholstered bench and a smooth matte floor. Illuminate the scene with a large diffused octabox slightly above eye level from camera left and a broad soft fill source from camera right. Light the white background separately to achieve a clean high-key appearance without losing the outlines of light clothing or hair. Retain subtle contact shadows and natural dimensionality. Use sufficient depth of field for every face to remain sharp across the group. Produce a bright commercial portrait with accurate skin color, clear eyes, and realistic fine detail."
}
```

---

## 8.2. fam-014 — Сонгодог хөрөг

### Photography Direction

| Property | Value |
|---|---|
| Style | Fine Art Photography |
| Lens | 85mm |
| Lighting | Directional Octabox, Fill and Rim Light |
| Color Palette | Charcoal, Dark Gray |
| Mood | Timeless, Dramatic, Elegant |
| Seat | Dark Upholstered Bench |

### Preset Data

```json
{
  "id": "fam-014",
  "name_mn": "Сонгодог хөрөг",
  "name_en": "Classic Fine Art Portrait",
  "description_mn": "Бараан дэвсгэр, уран сайхны гэрэл сүүдэртэй, үнэ цэнтэй сонгодог гэр бүлийн хөрөг.",
  "description_en": "A timeless fine-art family portrait with a rich charcoal backdrop and sculpted studio lighting.",
  "group_seat": "dark upholstered bench",
  "sort_order": 14,
  "internal_prompt": "Photograph the portrait straight on with a level camera and a gently compressed 85mm full-frame portrait perspective. Use a professional fine-art photography studio with a hand-painted charcoal gray canvas backdrop featuring subtle tonal variation and a dark upholstered bench with understated texture. Create soft dimensional lighting with an oversized octabox positioned approximately 35 degrees to camera left and slightly above eye level. Add controlled frontal fill to retain detail on the shadow side of every face and a subtle rear strip light for separation from the background. Avoid heavy black shadows around the eyes. Maintain rich but detailed dark tones, smooth tonal transitions, natural skin texture, and sufficient depth of field across the entire group. The result should resemble a carefully printed, timeless photographic portrait rather than a painting."
}
```

---

## 8.3. fam-015 — Зөөлөн бор студи

### Photography Direction

| Property | Value |
|---|---|
| Style | Timeless Minimal Studio |
| Lens | 75mm |
| Lighting | Large diffused softbox |
| Color Palette | Taupe, Oatmeal, Beige |
| Mood | Warm, Refined, Timeless |
| Seat | Beige Upholstered Bench |

### Preset Data

```json
{
  "id": "fam-015",
  "name_mn": "Зөөлөн бор студи",
  "name_en": "Timeless Beige Studio",
  "description_mn": "Зөөлөн бор, шаргал өнгийн дэвсгэртэй дулаахан, минимал студийн гэр бүлийн хөрөг.",
  "description_en": "A refined family studio portrait with warm beige tones, soft textures, and timeless lighting.",
  "group_seat": "beige upholstered bench",
  "sort_order": 15,
  "internal_prompt": "Photograph the portrait straight on with a level studio camera and a natural 75mm full-frame portrait perspective. Create a minimalist professional studio with a softly textured warm taupe backdrop, a matte beige floor, and a low-profile upholstered bench in natural oatmeal fabric. Introduce a subtle tonal gradient across the backdrop with slightly brighter illumination toward the center. Use a very large diffused key light from camera right and soft reflected fill from camera left. Keep shadows gentle but dimensional, with natural catchlights and consistent illumination across the entire group. Separate skin tones from the warm background through careful neutral white balance. Preserve realistic fabric detail and create the understated elegance of a premium family photography studio."
}
```

---

## 8.4. fam-016 — Пастель студи

### Photography Direction

| Property | Value |
|---|---|
| Style | Modern Editorial |
| Lens | 60mm |
| Lighting | Oversized diffused studio light |
| Color Palette | Sage Green, Cream, Warm White |
| Mood | Modern, Fresh, Stylish |
| Seat | Cream Upholstered Bench |

### Preset Data

```json
{
  "id": "fam-016",
  "name_mn": "Пастель студи",
  "name_en": "Modern Pastel Studio",
  "description_mn": "Пастель өнгө, нуман хэлбэрийн декортой орчин үеийн загварлаг студийн зураг.",
  "description_en": "A contemporary editorial family portrait with soft pastel colors and minimalist architectural shapes.",
  "group_seat": "cream upholstered bench",
  "sort_order": 16,
  "internal_prompt": "Photograph the portrait straight on with a level camera and a natural 60mm full-frame perspective. Create a contemporary editorial portrait studio with a muted sage-green backdrop, a large pale cream architectural arch, a matte warm-white floor, and a minimalist cream upholstered bench. Arrange the decorative shapes toward the sides so the background behind the faces remains simple. Use an oversized diffused studio light from camera left with a large white reflector on the opposite side and a gentle wash of light across the background. Create soft directional shadows that reveal the architectural shapes without distracting from the portrait. Keep pastel colors muted and realistic, with neutral skin illumination, crisp facial detail, and a fresh modern magazine aesthetic."
}
```

---

# 9. Seasonal & Lifestyle

## 9.1. fam-017 — Намрын хусан ой

### Photography Direction

| Property | Value |
|---|---|
| Style | Autumn Photography |
| Lens | 75mm |
| Lighting | Golden afternoon backlight |
| Color Palette | Gold, Yellow, Brown |
| Mood | Nostalgic, Warm, Romantic |
| Seat | Rustic Wooden Bench |

### Preset Data

```json
{
  "id": "fam-017",
  "name_mn": "Намрын хусан ой",
  "name_en": "Golden Birch Forest",
  "description_mn": "Алтан шаргал навчис, намрын нарны туяа бүхий хусан ойд авахуулсан мэт дурсамжтай зураг.",
  "description_en": "A warm autumn family portrait beneath golden birch trees and softly glowing afternoon sunlight.",
  "group_seat": "rustic wooden bench",
  "sort_order": 17,
  "internal_prompt": "Photograph the woodland scene straight on with a level camera and a gently compressed 75mm portrait perspective. Set the portrait in a peaceful Mongolian birch grove during peak autumn, with white birch trunks, golden yellow foliage, and a natural carpet of fallen leaves. Use a weathered wooden bench with warm brown tones. Keep tree trunks away from the outlines of the heads and create layered depth through the softly blurred forest. Let low afternoon sunlight filter through the distant leaves and create subtle golden highlights along the hair and shoulders. Illuminate the faces with soft open-shade daylight rather than patchy direct sunlight. Preserve realistic autumn colors, gentle background bokeh, natural leaf textures, and a nostalgic family photography atmosphere."
}
```

---

## 9.2. fam-018 — Цаст өвөл

### Photography Direction

| Property | Value |
|---|---|
| Style | Winter Photography |
| Lens | 70mm |
| Lighting | Overcast daylight and snow reflection |
| Color Palette | Snow White, Blue Gray, Evergreen |
| Mood | Peaceful, Fresh, Magical |
| Seat | Wooden Bench |

### Preset Data

```json
{
  "id": "fam-018",
  "name_mn": "Цаст өвөл",
  "name_en": "Winter Wonderland",
  "description_mn": "Цасан бүрхүүлтэй шилмүүст ой, өвлийн цэнгэг агаарыг мэдрүүлэх гэр бүлийн хөрөг.",
  "description_en": "A peaceful winter family portrait surrounded by snow-covered pine trees and soft winter daylight.",
  "group_seat": "wooden bench",
  "sort_order": 18,
  "internal_prompt": "Photograph the winter scene straight on with a level camera and a natural 70mm portrait perspective. Set the portrait in a quiet snowy forest clearing surrounded by snow-covered evergreen trees and softly layered woodland in the distance. Use a sturdy wooden bench with a clean dry seating surface and a light dusting of snow along its outer edges. Include a few subtle snowflakes in the distant background without obscuring facial details. Use soft overcast winter daylight with gentle frontal fill reflected from the snow. Preserve texture in the white snow and avoid excessive blue casts on skin. Balance cool blue-gray environmental tones with naturally warm facial illumination. Create a calm, realistic winter portrait with crisp detail and soft atmospheric depth."
}
```

---

## 9.3. fam-019 — Хаврын цэцэрлэг

### Photography Direction

| Property | Value |
|---|---|
| Style | Spring Blossom |
| Lens | 75mm |
| Lighting | Soft morning sunlight |
| Color Palette | Blush Pink, White, Fresh Green |
| Mood | Romantic, Airy, Delicate |
| Seat | White Garden Bench |

### Preset Data

```json
{
  "id": "fam-019",
  "name_mn": "Хаврын цэцэрлэг",
  "name_en": "Spring Blossom Garden",
  "description_mn": "Ягаан, цагаан цэцэгс дэлгэрсэн хаврын цэцэрлэгт авахуулсан мэт гэгээлэг гэр бүлийн зураг.",
  "description_en": "A bright spring family portrait surrounded by delicate pink and white flowering trees.",
  "group_seat": "white garden bench",
  "sort_order": 19,
  "internal_prompt": "Photograph the garden scene straight on with a level camera and a flattering 75mm full-frame portrait perspective. Create a peaceful spring orchard with flowering apple trees, delicate blush-pink and white blossoms, fresh green grass, and a simple white painted garden bench. Frame the upper outer edges of the composition with softly blurred flowering branches while keeping the central portrait area unobstructed. Add a few scattered petals on the grass and subtle layers of flowering trees in the distance. Use soft morning sunlight filtered through thin cloud with gentle backlighting on the blossoms and even diffused illumination across the faces. Preserve highlight detail in the petals and maintain a restrained pastel palette. Create an airy, romantic photographic atmosphere without artificial glow."
}
```

---

## 9.4. fam-020 — Шинэ жилийн дурсамж

### Photography Direction

| Property | Value |
|---|---|
| Style | New Year Lifestyle |
| Lens | 55mm |
| Lighting | Soft key light with fairy light bokeh |
| Color Palette | Gold, Deep Red, Evergreen, Cream |
| Mood | Festive, Intimate, Warm |
| Seat | Sofa |

### Preset Data

```json
{
  "id": "fam-020",
  "name_mn": "Шинэ жилийн дурсамж",
  "name_en": "New Year Family Memories",
  "description_mn": "Гацуур мод, дулаахан гэрлэн чимэглэлтэй шинэ жилийн баярын гэр бүлийн дурсгалын зураг.",
  "description_en": "A heartwarming New Year family portrait with a decorated fir tree and glowing festive lights.",
  "group_seat": "sofa",
  "sort_order": 20,
  "internal_prompt": "Photograph the sofa straight on with a level camera and a natural 55mm full-frame portrait perspective. Create a cozy New Year living room with a cream upholstered sofa, a beautifully decorated evergreen New Year fir tree positioned to one side, and warm white fairy lights glowing in the background. Include tasteful champagne-gold ornaments, deep red decorative accents, a few wrapped gifts near the edge of the room, and an understated evergreen garland. Keep the central background visually quiet. Use a broad diffused key light from camera left with gentle neutral fill across the faces. Let the festive lights create warm circular background bokeh without tinting skin orange. Preserve the rich colors of the decorations, realistic fabric textures, and the intimate atmosphere of a professionally photographed family New Year card."
}
```

---

## 9.5. fam-021 — Сонгодог номын сан

### Photography Direction

| Property | Value |
|---|---|
| Style | Heritage Luxury |
| Lens | 65mm |
| Lighting | Window light and subtle separation light |
| Color Palette | Walnut, Cognac, Brass |
| Mood | Distinguished, Classic, Sophisticated |
| Seat | Sofa |

### Preset Data

```json
{
  "id": "fam-021",
  "name_mn": "Сонгодог номын сан",
  "name_en": "Heritage Library Portrait",
  "description_mn": "Модон номын тавиур, сонгодог интерьер бүхий эрхэмсэг, үнэ цэнтэй гэр бүлийн хөрөг.",
  "description_en": "A distinguished family portrait in a classic private library with rich woodwork and timeless furnishings.",
  "group_seat": "sofa",
  "sort_order": 21,
  "internal_prompt": "Photograph the sofa straight on with a level camera and a gently compressed 65mm portrait perspective. Create an elegant private library with dark walnut bookshelves, carefully arranged antique books in muted tones, a warm cognac leather sofa, and subtle brass architectural details. Include a tall window with soft linen curtains and a distant reading lamp casting a restrained golden glow. Keep the books and decorative objects softly out of focus, with no prominent readable text. Use a large diffused window light from camera left, balanced by soft frontal fill and subtle separation lighting from the opposite side. Preserve the texture of the leather and wood without excessive reflections. Create a sophisticated, dignified photographic portrait with rich natural colors and the timeless quality of a family heirloom."
}
```

---

# 10. Prompt Engineering Guidelines

## 10.1. Prompt Structure

Бүх `internal_prompt` дараах бүтэцтэй байна.

```text
1. Camera direction and lens perspective.
2. Environment and interior.
3. Furniture and background details.
4. Lighting direction and quality.
5. Color treatment.
6. Photographic finish.
```

## 10.2. Separation of Responsibilities

| Feature | Prompt Builder | Preset |
|---|:---:|:---:|
| Person count | Yes | No |
| Reference mapping | Yes | No |
| Facial identity | Yes | No |
| Person positioning | Yes | No |
| Sitting and standing | Yes | No |
| Front and back rows | Yes | No |
| Body proportions | Yes | No |
| Framing | Yes | No |
| Camera direction | No | Yes |
| Environment | No | Yes |
| Furniture style | No | Yes |
| Lighting | No | Yes |
| Color palette | No | Yes |
| Photographic mood | No | Yes |
| Seat naming | Yes | Yes |

## 10.3. First Sentence Rule

Prompt builder нь `internal_prompt`-ийн эхний өгүүлбэрийн дараа
dynamic framing оруулдаг.

```typescript
const scene = scenePrompt.trim();

const framing = framingFor(
  front.length,
  back.length,
  seat,
);

const m = scene.match(/^(.+?[.!?])\s+([\s\S]+)$/);

paragraphs.push(
  !scene
    ? framing
    : m
      ? `${m[1]} ${framing} ${m[2]}`
      : `${scene} ${framing}`,
);
```

Тиймээс эхний өгүүлбэр заавал камерын чиглэл,
перспективийн мэдээлэлтэй байна.

### Correct

```text
Photograph the scene straight on with a level camera
and a natural 65mm portrait perspective.
```

### Incorrect

```text
Create a beautiful family of five people sitting
together and smiling at the camera.
```

Хоёр дахь хувилбар нь хэрэглэгчийн сонгосон layout-тай
зөрчилдөх боломжтой.

## 10.4. Lens Selection

| Environment | Recommended Perspective |
|---|---|
| Mongolian Ger | 40–45mm |
| Apartment | 50–55mm |
| Open Landscape | 55–70mm |
| Flower Garden | 65–75mm |
| Professional Studio | 60–85mm |
| Fine Art Portrait | 75–85mm |

> Эдгээр нь AI-д өгөх визуал чиглэл бөгөөд бодит камерын
> тохиргоог яг таг хэрэгжүүлэх баталгаа биш.

## 10.5. Lighting Principles

- Natural skin tones.
- Consistent light direction.
- Soft shadow transitions.
- Controlled highlights.
- Realistic contact shadows.
- Accurate environmental reflections.
- Sufficient fill light across all faces.
- No excessive HDR.
- No artificial facial glow.
- No excessive skin smoothing.

## 10.6. Avoid in Internal Prompts

Дараах заавруудыг preset дотор оруулахгүй.

```text
A family of four.
Two parents and three children.
Everyone sitting together.
The mother sitting in the middle.
The father standing behind.
All wearing matching clothes.
Everyone looking identical.
Close-up portrait.
Full-body portrait.
Crop at the waist.
```

Эдгээр нь dynamic layout, identity, framing болон
хэрэглэгчийн reference-тэй зөрчилдөж болно.

---

# 11. Prompt Builder Improvements

Доорх хэсгүүд нь одоогийн builder дээр нэмэх боломжтой
сайжруулалтын саналууд юм.

## 11.1. Group Focus

Зорилго:

- Урд болон арын эгнээний бүх хүнийг тод гаргах.
- Background blur хүний нүүрэнд нөлөөлөхөөс сэргийлэх.
- Хүмүүсийн sharpness жигд байх.

```typescript
if (!solo) {
  paragraphs.push(
    [
      "Keep every person's face, eyes, and facial features clearly in focus.",

      "Use sufficient depth of field for the entire group, including both seated and standing rows when present.",

      "Allow only the distant background and nonessential foreground elements to fall softly out of focus.",

      "Maintain consistent image sharpness, exposure, and photographic detail across all people.",
    ].join(" "),
  );
}
```

## 11.2. Identity Separation

Зорилго:

- Хүмүүсийн нүүр хоорондоо холилдохоос сэргийлэх.
- Нэг хүний үс, нүүрний хэлбэр нөгөө хүнд шилжихгүй байх.
- Reference хүн давхардахгүй байх.

```typescript
if (!solo) {
  paragraphs.push(
    [
      "Treat every reference person as a distinct individual.",

      "Preserve the unique facial characteristics of each person independently.",

      "Do not blend facial features between different reference images.",

      "Do not transfer one person's hairstyle, facial structure, or apparent age to another person.",

      "Do not create duplicate people or additional family members.",
    ].join(" "),
  );
}
```

## 11.3. Photographic Integration

Зорилго:

- Photoshop collage мэт харагдахаас сэргийлэх.
- Бүх хүнийг нэг камераар, нэг цаг хугацаанд авсан мэт болгох.
- Орчин болон хүний гэрэлтүүлгийг нийцүүлэх.

```typescript
paragraphs.push(
  [
    "The result must look like one photograph captured by a single camera at a single moment.",

    "Use one coherent camera perspective and consistent lighting direction throughout the image.",

    "Create physically believable contact shadows, natural overlaps, and realistic depth relationships.",

    "Match the lighting, contrast, color temperature, sharpness, and photographic texture of every person to the same environment.",

    "Avoid cutout edges, pasted-on appearances, artificial halos, and inconsistent background blur.",
  ].join(" "),
);
```

## 11.4. Natural Anatomy

Зорилго:

- Гар хурууны алдаа багасгах.
- Биеийн хэсгүүд хоорондоо холилдохоос сэргийлэх.
- Байгалийн хөдөлгөөн, биеийн харьцааг хадгалах.

```typescript
paragraphs.push(
  [
    "Maintain anatomically natural body proportions and believable posture.",

    "Keep visible hands, arms, shoulders, and legs correctly connected to their own person.",

    "Use physically plausible overlaps where people are close together.",

    "Avoid duplicated limbs, fused hands, floating body parts, and anatomically impossible contact.",
  ].join(" "),
);
```

## 11.5. Age-Appropriate Proportions

Зорилго:

- Хүүхдийг том хүнтэй адил хэмжээтэй болгохгүй байх.
- Хүүхэд, насанд хүрсэн хүний биеийн харьцааг ялгах.
- Хүний харагдах насыг хадгалах.

```typescript
if (!solo) {
  paragraphs.push(
    [
      "Respect age-appropriate differences in height, shoulder width, head-to-body ratio, and body proportions.",

      "Children must retain natural child proportions appropriate to their apparent age.",

      "Do not enlarge children to adult size or reduce adults to child-sized proportions.",

      "Keep height differences believable within the assigned layout.",
    ].join(" "),
  );
}
```

## 11.6. Row Capacity Validation

Одоогийн `ROW_SIDES` нэг эгнээнд хамгийн ихдээ 5 хүнийг дэмждэг.

```typescript
if (front.length > 5 || back.length > 5) {
  throw new Error(
    "Нэг эгнээнд хамгийн ихдээ 5 хүн байрлуулах боломжтой.",
  );
}
```

### Recommended Layouts

| Total People | Front Row | Back Row |
|---|---:|---:|
| 2 | 2 | 0 |
| 3 | 2 | 1 |
| 4 | 2 | 2 |
| 5 | 3 | 2 |
| 6 | 3 | 3 |
| 7 | 4 | 3 |
| 8 | 4 | 4 |
| 9 | 5 | 4 |

Эдгээр нь default layout-ийн санал бөгөөд хэрэглэгчийн сонгосон
өөр хүчинтэй байрлалыг хүчээр өөрчлөхгүй.

## 11.7. Empty Seat Handling

Одоогийн builder бүх хүн зогссон үед ч урд нь хоосон суудал
харуулах заавар өгдөг.

Outdoor preset-үүдэд хоосон сандлыг нуух боломжтой болгох санал:

```typescript
export interface GroupScene {
  seat: string | null;
  showEmptySeat?: boolean;
}
```

### Apartment Example

```typescript
const apartmentScene: GroupScene = {
  seat: "sofa",
  showEmptySeat: true,
};
```

### Outdoor Example

```typescript
const outdoorScene: GroupScene = {
  seat: "rustic wooden bench",
  showEmptySeat: false,
};
```

### Dynamic Seat

```typescript
const visibleSeat =
  front.length > 0 || setting.showEmptySeat !== false
    ? setting.seat
    : null;
```

### Back Row Title

```typescript
const backRowTitle = front.length
  ? `Back row — standing behind the ${
      setting.seat ?? "seated row"
    }:`
  : visibleSeat
    ? `Standing row — behind the ${visibleSeat}:`
    : "Standing row — from left to right:";
```

```typescript
if (back.length) {
  paragraphs.push(
    [
      backRowTitle,

      ...back.map(
        (p, i) =>
          `- ${spotLabel(backSpots[i])}: ${img(p)}.`,
      ),
    ].join("\n"),
  );
}
```

### Framing

```typescript
const framing = framingFor(
  front.length,
  back.length,
  visibleSeat,
);
```

> Анхаарах: `showEmptySeat: false` хэрэгжүүлэх үед preset-ийн
> `internal_prompt` доторх сандал, буйданг заавал харуулах
> өгүүлбэрүүдийг мөн нөхцөлтэй болгоно.

---

# 12. JSON Generator

Энэхүү Markdown файл дотор байгаа 20 ширхэг JSON preset-ийг
автоматаар уншиж, shared configuration-тай нэгтгэн
database import хийхэд зориулсан JSON array үүсгэнэ.

## 12.1. File Structure

```text
project/
├── family-presets.md
├── generate-family-presets.mjs
└── family-presets.json
```

## 12.2. Generator Script

Файлын нэр:

`generate-family-presets.mjs`

```javascript
import {
  readFileSync,
  writeFileSync,
} from "node:fs";

// ------------------------------------------------------------
// CONFIGURATION
// ------------------------------------------------------------

const INPUT_FILE = "family-presets.md";
const OUTPUT_FILE = "family-presets.json";

const EXAMPLE_BASE_URL =
  "https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev";

const FAMILY_DEFAULTS = {
  category_id: "cat-family",

  output_ratio: "4:3",

  steps: 1,

  price_mnt: 8900,

  eta_min: "1–2",

  warnings_mn: [
    "Нүүр царай тод, гэрэлтүүлэг сайтай зураг оруулна уу.",
    "Хүн бүрийн зургийг тусад нь оруулна уу.",
    "Арын орчин жишээ зурагтай яг адилгүй байж болно.",
    "AI үр дүн бодит зурагтай 100% ижил биш байж болно."
  ],

  // NOT NULL column: fam-001's example as a placeholder until a real one exists.
  example_output: `${EXAMPLE_BASE_URL}/e23d8d6c-6a58-465a-ae14-a28c46867994.png`,

  example_inputs: [
    `${EXAMPLE_BASE_URL}/69dab438-73a7-4bd8-9e16-f6b5d06ba7ff.png`,
    `${EXAMPLE_BASE_URL}/2335292f-8441-4236-a0bf-5f83bbb8f8c9.png`,
    `${EXAMPLE_BASE_URL}/faf49e0c-71ac-442b-acdd-a3da96ae2354.png`
  ],

  options: null,

  required_uploads: null,

  created_at: new Date().toISOString(),

  ai_model: "gpt-image-2.6-sunburst",

  is_active: false,

  required_min: 2,

  required_max: 5,

  example_type: "single",

  example_before: null,

  example_output_prompt: null,

  public_discount_pct: 0
};

// ------------------------------------------------------------
// READ MARKDOWN FILE
// ------------------------------------------------------------

const markdown = readFileSync(
  INPUT_FILE,
  "utf8"
);

// ------------------------------------------------------------
// EXTRACT JSON CODE BLOCKS
// ------------------------------------------------------------

const jsonBlocks = [
  ...markdown.matchAll(
    /^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm
  )
];

if (jsonBlocks.length === 0) {
  throw new Error(
    "No JSON preset blocks found in Markdown."
  );
}

// ------------------------------------------------------------
// PARSE PRESETS
// ------------------------------------------------------------

const presetDefinitions = jsonBlocks.map(
  (match, index) => {
    try {
      return JSON.parse(match[1].trim());
    } catch (error) {
      throw new Error(
        `Invalid JSON in block ${index + 1}: ${error.message}`
      );
    }
  }
);

// ------------------------------------------------------------
// MERGE SHARED DEFAULTS
// ------------------------------------------------------------

const presets = presetDefinitions.map(
  (preset) => ({
    ...FAMILY_DEFAULTS,
    ...preset
  })
);

// ------------------------------------------------------------
// VALIDATION
// ------------------------------------------------------------

const ids = new Set();
const sortOrders = new Set();

const requiredFields = [
  "id",
  "name_mn",
  "name_en",
  "description_mn",
  "description_en",
  "internal_prompt",
  "group_seat"
];

for (const preset of presets) {
  for (const field of requiredFields) {
    if (
      typeof preset[field] !== "string" ||
      !preset[field].trim()
    ) {
      throw new Error(
        `Missing ${field}: ${preset.id ?? "Unknown"}`
      );
    }
  }

  if (!/^fam-\d{3}$/.test(preset.id)) {
    throw new Error(
      `Invalid preset ID: ${preset.id}`
    );
  }

  if (ids.has(preset.id)) {
    throw new Error(
      `Duplicate preset ID: ${preset.id}`
    );
  }

  if (!Number.isInteger(preset.sort_order)) {
    throw new Error(
      `Invalid sort_order: ${preset.id}`
    );
  }

  if (sortOrders.has(preset.sort_order)) {
    throw new Error(
      `Duplicate sort order: ${preset.sort_order}`
    );
  }

  if (preset.required_min > preset.required_max) {
    throw new Error(
      `Invalid upload limits: ${preset.id}`
    );
  }

  if (
    !/^(.+?[.!?])\s+([\s\S]+)$/.test(
      preset.internal_prompt.trim()
    )
  ) {
    throw new Error(
      `Invalid prompt structure: ${preset.id}`
    );
  }

  ids.add(preset.id);
  sortOrders.add(preset.sort_order);
}

// ------------------------------------------------------------
// EXPECTED PRESET COUNT
// ------------------------------------------------------------

if (presets.length !== 20) {
  throw new Error(
    `Expected 20 presets, received ${presets.length}`
  );
}

for (let i = 2; i <= 21; i++) {
  const expectedId =
    `fam-${String(i).padStart(3, "0")}`;

  if (!ids.has(expectedId)) {
    throw new Error(
      `Missing preset: ${expectedId}`
    );
  }
}

// ------------------------------------------------------------
// SORT
// ------------------------------------------------------------

presets.sort(
  (a, b) => a.sort_order - b.sort_order
);

// ------------------------------------------------------------
// EXPORT JSON
// ------------------------------------------------------------

writeFileSync(
  OUTPUT_FILE,
  JSON.stringify(presets, null, 2),
  "utf8"
);

// ------------------------------------------------------------
// SUMMARY
// ------------------------------------------------------------

console.log(
  `Successfully generated ${presets.length} presets.`
);

console.log(
  `Output file: ${OUTPUT_FILE}`
);

console.table(
  presets.map((preset) => ({
    id: preset.id,
    name: preset.name_mn,
    seat: preset.group_seat,
    order: preset.sort_order,
    active: preset.is_active
  }))
);
```

## 12.3. Run Generator

```bash
node generate-family-presets.mjs
```

## 12.4. Expected Output

```text
Successfully generated 20 presets.
Output file: family-presets.json
```

## 12.5. Import Notes

- JSON array нь бүх shared default талбарыг агуулна.
- `fam-001` хуучин preset-ийг өөрчлөхгүй.
- `fam-002`-оос `fam-021` хүртэлх preset үүсгэнэ.
- Database schema-ийн `group_seat` төрөлтэй нийцэж байгаа эсэхийг шалгана.
- `example_output` nullable эсэхийг шалгана.
- Existing ID болон sort order давхцах эсэхийг database дээр тусад нь шалгана.
- Example зураг үүсгэсний дараа `is_active`-ийг `true` болгоно.
- Markdown дотор нэмэлт JSON block оруулбал generator-ийн validation болон expected count-ийг тохируулна.

---

# 13. Future Premium Presets

Цаашид хөгжүүлэх боломжтой premium preset collection.

| ID | Name MN | Concept | Suggested Price |
|---|---|---|---:|
| fam-022 | Монголын өв соёл | Traditional Mongolian Clothing | 12,900₮ |
| fam-023 | Цагаан сарын золголт | Traditional Lunar New Year | 12,900₮ |
| fam-024 | Наадмын дурсамж | Mongolian Naadam Festival | 12,900₮ |
| fam-025 | Хаадын өргөө | Mongolian Historical Interior | 16,900₮ |
| fam-026 | Цагаан харш | European Luxury Mansion | 12,900₮ |
| fam-027 | Хар цагаан хөрөг | Monochrome Fine Art | 8,900₮ |
| fam-028 | 1990 оны дурсамж | Retro Mongolian Photography | 12,900₮ |
| fam-029 | Ээжийн цэцэрлэг | Luxury Floral Studio | 12,900₮ |
| fam-030 | Үе дамжсан хөрөг | Three-Generation Portrait | 12,900₮ |
| fam-031 | Хөдөөний зуны амралт | Summer Ger Landscape | 8,900₮ |
| fam-032 | Морьтой тал нутаг | Mongolian Horse Landscape | 12,900₮ |
| fam-033 | Оройн Улаанбаатар | Luxury City Rooftop | 12,900₮ |
| fam-034 | Өвлийн модон байшин | Fireplace Cabin | 8,900₮ |
| fam-035 | Далайн эрэг | Tropical Beach Sunset | 8,900₮ |
| fam-036 | Хуримын дурсамж | Elegant Wedding Family | 16,900₮ |

> Эдгээр нь дараагийн хөгжүүлэлтийн санаанууд бөгөөд одоогийн
> 20 preset-ийн JSON export-д орохгүй.

---

# 14. Recommended Launch Order

Эхний ээлжид дараах 8 preset-ийн example output үүсгэж,
чанарыг туршихыг зөвлөж байна.

| Priority | ID | Preset | Reason |
|---:|---|---|---|
| 1 | fam-010 | Тооноор тусах наран | Cultural differentiation |
| 2 | fam-002 | Цагаан интерьер | Broad appeal |
| 3 | fam-015 | Зөөлөн бор студи | Timeless photography |
| 4 | fam-007 | Хангайн уулс | Mongolian landscape |
| 5 | fam-012 | Алтан хээтэй хоймор | Heritage portrait |
| 6 | fam-005 | Цэцэгт хөндий | Colorful outdoor photography |
| 7 | fam-014 | Сонгодог хөрөг | Premium framed portrait |
| 8 | fam-003 | Дулаахан гэр | Natural lifestyle |

## Suggested Category Filters

| Filter | Preset IDs |
|---|---|
| Бүгд | fam-001 — fam-021 |
| Гэрийн орчин | fam-001 — fam-004 |
| Байгаль | fam-005 — fam-009 |
| Монгол гэр | fam-010 — fam-012 |
| Студи | fam-013 — fam-016 |
| Улирлын | fam-017 — fam-019 |
| Баярын | fam-020 |
| Сонгодог | fam-014, fam-015, fam-021 |

---

# 15. Quality Assurance Checklist

## 15.1. Identity Preservation

- [ ] Reference зураг бүрийн хүн яг нэг удаа гарсан.
- [ ] Нэмэлт хүн үүсээгүй.
- [ ] Аль нэг хүн алга болоогүй.
- [ ] Нүүр хоорондоо холилдоогүй.
- [ ] Хүний харагдах нас хадгалагдсан.
- [ ] Арьсны үндсэн өнгө хадгалагдсан.
- [ ] Үсний хэлбэр танигдахуйц байгаа.
- [ ] Нүүрний онцлог хэт өөрчлөгдөөгүй.
- [ ] Хэт гоо сайхны засвар хийгдээгүй.

## 15.2. Group Layout

- [ ] Front row зөв байрласан.
- [ ] Back row зөв байрласан.
- [ ] Left/right байрлал солигдоогүй.
- [ ] Хэрэглэгчийн сонгосон дараалал хадгалагдсан.
- [ ] Asymmetric layout хадгалагдсан.
- [ ] Хоосон байрлалд нэмэлт хүн үүсээгүй.
- [ ] Бүх хүний нүүр харагдаж байгаа.
- [ ] Хүүхдийн хэмжээ насандаа тохирсон.
- [ ] Хүмүүсийн биеийн харьцаа бодитой.

## 15.3. Photography Quality

- [ ] Нүүр бүр хангалттай тод.
- [ ] Нүдний фокус зөв.
- [ ] Бүх хүн нэг гэрэлтүүлэгтэй мэт харагдах.
- [ ] Хүний нүүр хэт цайгаагүй.
- [ ] Хэт бараан сүүдэргүй.
- [ ] Арьсны өнгө байгалийн.
- [ ] Background blur зохистой.
- [ ] Хүмүүсийн ирмэг хайчилж наасан мэт харагдахгүй.
- [ ] Толгойн дээд хэсэг тасраагүй.
- [ ] Camera perspective бодитой.
- [ ] Output ratio 4:3.

## 15.4. Anatomy

- [ ] Гар хурууны хэлбэр зөв.
- [ ] Илүү гар, хөл үүсээгүй.
- [ ] Хүний бие хоорондоо нийлээгүй.
- [ ] Мөр, хүзүү, толгойн харьцаа зөв.
- [ ] Суудалтай хүрэлцэж буй хэсэг бодитой.
- [ ] Хүний байрлал физикийн хувьд боломжтой.
- [ ] Хүмүүсийн хоорондын давхцал байгалийн.

## 15.5. Environment

- [ ] Орчин preset-ийн тайлбартай нийцсэн.
- [ ] Furniture болон group_seat хоорондоо таарсан.
- [ ] Арын орчин хүний нүүрийг халхлаагүй.
- [ ] Илүү хүн, дүрс, нүүр үүсээгүй.
- [ ] Шаардлагагүй бичиг, watermark байхгүй.
- [ ] Хэт олон жижиг чимэглэлгүй.
- [ ] Хүний сүүдэр орчинтой нийцсэн.

## 15.6. Mongolian Ger

- [ ] Монгол гэрийн архитектур танигдахуйц.
- [ ] Тооно боломжийн дугуй хэлбэртэй.
- [ ] Унинуудын чиглэл зөв.
- [ ] Уламжлалт модон тавилга бодитой.
- [ ] Тооноор тусах гэрэл байгалийн.
- [ ] Нарны шууд туяа нүүрийг хэт цайруулаагүй.
- [ ] Гэрийн багана нүүр халхлаагүй.
- [ ] Хээ угалз хэт их биш.
- [ ] Монгол гэр өөр төрлийн майхан болж хувираагүй.

## 15.7. Database

- [ ] Preset ID давхцаагүй.
- [ ] Sort order давхцаагүй.
- [ ] Category ID зөв.
- [ ] Example input URLs ажиллаж байгаа.
- [ ] Example output URL ажиллаж байгаа.
- [ ] Internal prompt хадгалагдсан.
- [ ] Group seat зөв.
- [ ] Required min/max зөв.
- [ ] Price зөв.
- [ ] AI model зөв.
- [ ] Active status зөв.
- [ ] Mongolian text UTF-8 encoding зөв.

---

# 16. Recommended Testing Matrix

Preset бүрийг боломжтой бол дараах layout-уудаар туршина.

| Test | People | Front | Back | Purpose |
|---|---:|---:|---:|---|
| T01 | 2 | 2 | 0 | Basic seated portrait |
| T02 | 2 | 0 | 2 | Standing portrait |
| T03 | 3 | 2 | 1 | Center back gap |
| T04 | 3 | 1 | 2 | Single seated person |
| T05 | 4 | 2 | 2 | Standard family |
| T06 | 5 | 3 | 2 | Medium family |
| T07 | 6 | 3 | 3 | Multi-row portrait |
| T08 | 7 | 4 | 3 | Large family |
| T09 | 8 | 4 | 4 | Large symmetric layout |
| T10 | 9 | 5 | 4 | Maximum capacity |
| T11 | 5 | 2 | 3 | Alternative layout |
| T12 | 4 | 3 | 1 | Asymmetric positioning |

## Additional Test Cases

- [ ] Өвөө, эмээ, ач зээ.
- [ ] Аав, ээж, бага насны хүүхэд.
- [ ] Гурван үеийн гэр бүл.
- [ ] Зөвхөн ахмад настнууд.
- [ ] Өөр өөр насны хүүхдүүд.
- [ ] Өөр өөр гэрэлтүүлэгтэй reference зургууд.
- [ ] Өөр өөр resolution-тэй reference зургууд.
- [ ] Хар цагаан хуучны reference зураг.
- [ ] Нүдний шилтэй хүмүүс.
- [ ] Үндэсний хувцастай хүмүүс.
- [ ] Орчин үеийн хувцастай хүмүүс.
- [ ] Нэг талдаа төвлөрсөн asymmetric layout.

---

# 17. Document Status

| Item | Status |
|---|---|
| Preset Definitions | Complete |
| Mongolian Names | Complete |
| English Names | Complete |
| Mongolian Descriptions | Complete |
| English Descriptions | Complete |
| Internal Prompts | Complete |
| Photography Direction | Complete |
| Group Seat Mapping | Complete |
| Shared Configuration | Complete |
| JSON Generator | Provided |
| Prompt Builder Recommendations | Provided |
| Example Image Generation | Pending |
| AI Output Testing | Pending |
| Database Import | Pending |
| Production Activation | Pending |

---

**Document:** Family Portrait AI Preset Collection  
**Filename:** `family-presets.md`  
**Version:** 1.0  
**Total New Presets:** 20  
**Future Preset Concepts:** 15  
**Encoding:** UTF-8
````