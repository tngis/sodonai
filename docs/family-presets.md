# Гэр бүлийн зургийн preset-үүд: одоо байгаа `fam-001` + 20 шинэ (ноорог)

> **Төлөв:** `fam-001` нь DB-д идэвхтэй байгаа (доор одоогийн утгаар нь).
> `fam-002` – `fam-021` нь зөвхөн баримт бичиг. DB-д ороогүй, жишээ зураг үүсгээгүй.
> DB-д оруулахдаа доорх талбаруудыг `public.presets` хүснэгтийн баганатай
> нэг бүрчлэн тааруулна (`fam-001`-ийн бүтэцтэй ижил).

## Бүх preset-д нийтлэг талбарууд

| Талбар | Утга | Тайлбар |
|---|---|---|
| `category_id` | `cat-family` | Group-layout flow (хүний тоо → зураг → байршуулах) автоматаар ажиллана |
| `ai_model` | `gpt-image-2.6-sunburst` | `src/lib/ai/generate.ts` ADAPTERS-д бүртгэлтэй |
| `price_mnt` | `8900` | `fam-001`-тэй ижил |
| `eta_min` | `1–2` | |
| `steps` | `1` | |
| `required_min` / `required_max` | `2` / `5` | Group-layout flow хамгийн ихдээ 5 хүн дэмждэг |
| `example_type` | `single` | |
| `public_discount_pct` | `0` | |
| `is_active` | `false` | Жишээ зураг (`example_output`, `example_inputs`) бэлэн болтол идэвхгүй |
| `options` | `null` | |
| `group_seat` / `group_light` | preset бүрийн доор | Доорх "Суудал ба гэрэл" (migration `0030`) |
| `warnings_mn` | доорх 3 мөр | `fam-001`-тэй ижил |

```
Царайны детал сайн гарсан зураг оруулна уу.
Фон жишээтэй яг адилгүй байж болно.
AI үр дүн 100% ижил биш байж болно.
```

## `internal_prompt` бичих дүрэм

Group-layout builder (`src/lib/group-layout-prompt.ts`) хэн суух/зогсох, дүр
төрх, толгойн харьцаа, кадрыг өөрөө үүсгэдэг. Тиймээс `internal_prompt` нь
**зөвхөн scene**:

1. **Эхний өгүүлбэр = камер.** Builder кадрын өгүүлбэрийг ("Include the seated
   people's laps…") эхний өгүүлбэрийн ард оруулдаг.
2. Дараа нь орчин, гэрэл, хувцас, өнгө төрх.
3. **Хориотой:** хүний тоо, хэн суух/зогсох, поз ("People are sitting…"), дүр
   төрх хадгалах заавар — эдгээр нь layout-тай давхардаж, зөрчилдөнө.
4. Арьсны гэрлийг саармаг байлгах ("keep the light on skin neutral").
5. Хар цагаан / монохром стиль хэрэглэхгүй — builder "Preserve individual skin
   tones" гэж заадаг тул зөрчилдөнө.

## Суудал ба гэрэл — `group_seat`, `group_light`

Group-layout builder (`src/lib/group-layout-prompt.ts`) хүмүүсийн байрлалын
текстэд суудал болон гэрлийг нэрлэдэг. Эдгээрийг scene-тэй тааруулахын тулд
`presets` хүснэгтийн 2 багананд хадгална (`supabase/migrations/0030_preset_group_scene.sql`).
Админ хуудсанд гэр бүлийн ангиллын preset засахад "Суудал (англиар)", "Гэрэл
(англиар)" талбар гарна.

| Багана | Утга | Prompt-д |
|---|---|---|
| `group_seat` | суудлын нэр, англиар | "seated side by side on the same {seat}", "standing behind the {seat}". `sofa` үед "same cushion line", бусад үед "at the same height". `null` бол суудлыг нэрлэхгүй ("seated side by side", "standing behind the seated row"). |
| `group_light` | нийтлэг гэрэл, англиар | "Light everyone with the same {light}". `window` бол хуучин "from the same window". `null` бол "Light everyone the same way". |

Газар суусан scene-д `group_seat`-д дэвсгэрийн нэр (`picnic blanket`, `felt rug`)
өгөх эсвэл `null` орхиж, газар/дэвсгэрийг scene-д бичнэ. Хоёулаа зүгээр ажиллана.

Утга бүр 80 тэмдэгт хүртэл. Гэрэл нь цонх биш preset-үүдэд (студи, гадаа, тооно
г.м.) заавал `group_light` өгнө — эс бөгөөс scene-тэй зөрчилдөнө.

## Тойм

| # | id | Нэр (mn) | Name (en) | Суудал | Харьцаа | Төлөв |
|---|---|---|---|---|---|---|
| 0 | `fam-001` | Гэр бүл | Family at Home | sofa | 4:3 | ✅ идэвхтэй |
| 1 | `fam-002` | Цагаан сар | Tsagaan Sar Celebration | sofa | 4:3 | ✅ |
| 2 | `fam-003` | Шинэ жилийн үдэш | New Year's Eve | sofa | 4:3 | ✅ |
| 3 | `fam-004` | Студийн сонгодог хөрөг | Classic Studio Portrait | sofa | 4:3 | ✅ |
| 4 | `fam-005` | Скандинав өглөө | Scandinavian Morning | sofa | 4:3 | ✅ |
| 5 | `fam-006` | Номын сантай танхим | Library Lounge | sofa | 4:3 | ✅ |
| 6 | `fam-007` | Хаврын цэцэг | Spring Blossoms | sofa | 4:3 | ✅ |
| 7 | `fam-008` | Намрын дулаан | Cozy Autumn | sofa | 4:3 | ✅ |
| 8 | `fam-009` | Хотын гэрэлт үдэш | City Lights Evening | sofa | 4:3 | ✅ |
| 9 | `fam-010` | 70-аад оны ретро | 70s Retro Living Room | sofa | 4:3 | ✅ |
| 10 | `fam-011` | Ижил пижамтай өглөө | Matching Pajamas Morning | sofa | 4:3 | ✅ |
| 11 | `fam-012` | Монгол гэрт | Inside the Ger | painted wooden bench | 4:3 | ✅ |
| 12 | `fam-013` | Тал нутгийн алтан цаг | Steppe Golden Hour | wooden bench | 4:3 | ✅ |
| 13 | `fam-014` | Зуны цэцэрлэгт хүрээлэн | Summer Park | park bench | 4:3 | ✅ |
| 14 | `fam-015` | Нарсан ойн байшин | Forest Cabin | log bench | 4:3 | ✅ |
| 15 | `fam-016` | Хөвсгөлийн эрэг | Lake Khövsgöl Shore | driftwood bench | 4:3 | ✅ |
| 16 | `fam-017` | Өвлийн цасан үлгэр | Winter Wonderland | wooden bench | 4:3 | ✅ |
| 17 | `fam-018` | Ордны сонгодог хөрөг | Grand Formal Portrait | tufted settee | 4:3 | ✅ |
| 18 | `fam-019` | Кафены булан | Café Corner | café banquette | 4:3 | ✅ |
| 19 | `fam-020` | Хөдөөгийн байшингийн үүдэнд | Countryside Porch | porch bench | 4:3 | ✅ |
| 20 | `fam-021` | Цэцгийн хүлэмж | Greenhouse Garden | garden bench | 4:3 | ✅ |

`sort_order`: `fam-001` = 1, шинэ preset-үүд 2–21 (дээрх дарааллаар).

---

## Одоо байгаа preset

### 0. `fam-001` — Гэр бүл (DB-д идэвхтэй)
Доорх нь production DB-ийн одоогийн утгууд (2026-11-28).

| Талбар | Одоогийн утга | Санал / тайлбар |
|---|---|---|
| `id` | `fam-001` | |
| `category_id` | `cat-family` | |
| `name_mn` | Гэр бүл | |
| `name_en` | Family at Home | 2026-11-28-нд англи болгосон (өмнө нь "Гэр бүл") |
| `description_mn` | Орчин үеийн орон сууцанд буйдан дээр сууж байгаа мэт. | |
| `description_en` | As if seated on a sofa in a modern apartment. | 2026-11-28-нд англи болгосон (өмнө нь монголоор) |
| `output_ratio` | `4:3` | |
| `sort_order` | `1` | |
| `group_seat` | `sofa` | migration `0030`-аар 2026-11-28-нд тохируулсан |
| `group_light` | `window` | migration `0030`-аар 2026-11-28-нд тохируулсан |
| `price_mnt` | `8900` | |
| `eta_min` | `1–2` | |
| `steps` | `1` | |
| `required_min` | `2` | |
| `required_max` | `9` | ⚠️ flow хамгийн ихдээ 5 хүн дэмждэг — санал: `5` |
| `ai_model` | `chatgpt-2-image` | `supabase/migrations/0029_family_scene_prompt.sql` deploy-тэй хамт `gpt-image-2.6-sunburst` болно |
| `is_active` | `true` | |
| `example_type` | `single` | |
| `public_discount_pct` | `0` | |
| `options` | `null` | |

**warnings_mn:**
```
Царайны детал сайн гарсан зураг оруулна уу.
Фон жишээтэй яг адилгүй байж болно.
AI үр дүн 100% ижил биш байж болно.
```

**example_output:**
- `https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev/e23d8d6c-6a58-465a-ae14-a28c46867994.png`

**example_inputs:**
- `https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev/69dab438-73a7-4bd8-9e16-f6b5d06ba7ff.png`
- `https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev/2335292f-8441-4236-a0bf-5f83bbb8f8c9.png`
- `https://pub-de6aef11c4df4bdc90ba500af0f82768.r2.dev/faf49e0c-71ac-442b-acdd-a3da96ae2354.png`

**internal_prompt — одоогийн (scene-only, 2026-11-24-нд сольсон):**
```
Photograph the sofa straight on with a level camera. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

**internal_prompt — хуучин (2026-11-24 хүртэл, rollback-д хэрэглэнэ):**
```
People are sitting together on a sofa, gentle morning sunlight shining through curtains, modern apartment interior, natural colors, nostalgic yet vibrant look. Preserve each person’s natural identity, face, proportions, and unique details exactly as they appear; adjust their body size naturally and well. Make the sofa appear straight, as if photographed directly from the front. Adjust the camera angle slightly higher (from above waist level).
```

#### AI руу явдаг бүтэн prompt — жишээ
Бүтэн prompt-ийг `src/lib/group-layout-prompt.ts` (`composePrompt`) хэрэглэгчийн сонгосон хүний тоо, байрлалаас угсарч, төгсгөлд нь дээрх scene-ийг залгадаг. "Image N" нь AI руу илгээсэн N дахь зураг. Доорх жишээнүүдийг одоогийн кодоор (2026-11-28) гаргасан; бодит prompt байрлал бүрээр өөр байна.

#### 2 хүн — хоёулаа суусан
```
Create one photorealistic family portrait using both reference people exactly once. Left and right are from the viewer's perspective.

Front row — seated side by side on the same sofa, from left to right:
- Left seat: Image 1.
- Right seat: Image 2.

Both are seated on the same cushion line.

Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light both people from the same window, but do not give them the same skin tone; they should simply look like they were photographed together under the same light.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make both heads the same size.

Photograph the sofa straight on with a level camera. Include the seated people's laps and leave space above their heads. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

#### 3 хүн — гурвуулаа суусан
```
Create one photorealistic family portrait using all three reference people exactly once. Left and right are from the viewer's perspective.

Front row — seated side by side on the same sofa, from left to right:
- Left seat: Image 1.
- Middle seat: Image 2.
- Right seat: Image 3.

Image 2 sits directly between Image 1 and Image 3. All three are seated on the same cushion line.

Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light everyone from the same window, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size.

Photograph the sofa straight on with a level camera. Include the seated people's laps and leave space above their heads. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

#### 3 хүн — 2 суусан, 1 тэдний дунд ард зогссон
```
Create one photorealistic family portrait using all three reference people exactly once. Left and right are from the viewer's perspective.

Front row — seated side by side on the same sofa, from left to right:
- Left seat: Image 1.
- Right seat: Image 2.

Back row — standing behind the sofa:
- Back center: Image 3.

Both are seated on the same cushion line. Image 3 stands behind and between Image 1 and Image 2, with their face visible above the gap between their heads.

Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light everyone from the same window, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group.

Photograph the sofa straight on with a level camera. Include the seated people's laps and leave space above the standing person's head. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

#### 4 хүн — 3 суусан, 1 ард зогссон
```
Create one photorealistic family portrait using all four reference people exactly once. Left and right are from the viewer's perspective.

Front row — seated side by side on the same sofa, from left to right:
- Left seat: Image 1.
- Middle seat: Image 2.
- Right seat: Image 3.

Back row — standing behind the sofa:
- Back center: Image 4.

Image 2 sits directly between Image 1 and Image 3. All three are seated on the same cushion line. Image 4 stands behind Image 2, with their face visible above Image 2's head.

Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light everyone from the same window, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group.

Photograph the sofa straight on with a level camera. Include the seated people's laps and leave space above the standing person's head. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

#### 5 хүн — 3 суусан, 2 ард зогссон
```
Create one photorealistic family portrait using all five reference people exactly once. Left and right are from the viewer's perspective.

Front row — seated side by side on the same sofa, from left to right:
- Left seat: Image 1.
- Middle seat: Image 2.
- Right seat: Image 3.

Back row — standing behind the sofa:
- Back, between the left and middle seats: Image 4.
- Back, between the middle and right seats: Image 5.

Image 2 sits directly between Image 1 and Image 3. All three are seated on the same cushion line. Image 4 stands behind and between Image 1 and Image 2, with their face visible above the gap between their heads. Image 5 stands behind and between Image 2 and Image 3, with their face visible above the gap between their heads.

Use each person's own reference for facial structure, apparent age, hairstyle, and complexion. Preserve individual skin tones and natural skin texture. Light everyone from the same window, but do not give everyone the same skin tone; they should simply look like they were photographed together under the same light.

Keep each person's head naturally scaled to their own neck, shoulders, and torso. Do not independently enlarge faces to fill the frame or make every head the same size. Keep the seated and standing rows close enough to look like one group.

Photograph the sofa straight on with a level camera. Include the seated people's laps and leave space above both standing people's heads. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.
```

---

## Шинэ preset-үүд

### 1. `fam-002` — Цагаан сар
- **name_mn:** Цагаан сар
- **name_en:** Tsagaan Sar Celebration
- **description_mn:** Цагаан сарын засалтай гэрт, үндэсний дээлтэй гэр бүлийн баярын хөрөг.
- **description_en:** A festive family portrait in national deel, at home decorated for Tsagaan Sar.
- **output_ratio:** 4:3 · **sort_order:** 2 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Dress everyone in traditional Mongolian deel in rich jewel tones with silk sashes. Set the portrait in a warm Mongolian living room decorated for Tsagaan Sar, with a low festive table of layered ul boov pastries kept below knee height so it never covers anyone. Use soft window daylight with a warm lamp glow, and keep the light on skin neutral.
  ```

### 2. `fam-003` — Шинэ жилийн үдэш
- **name_mn:** Шинэ жилийн үдэш
- **name_en:** New Year's Eve
- **description_mn:** Гацуур мод, гэрэлт чимэглэлтэй дулаахан зочны өрөөнд шинэ жилийн гэр бүлийн зураг.
- **description_en:** A New Year family photo in a cosy living room with a decorated tree and fairy lights.
- **output_ratio:** 4:3 · **sort_order:** 3 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `soft key light from the front`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a cosy living room on New Year's Eve, with a decorated fir tree to one side and warm fairy lights softly out of focus in the background. Dress everyone in smart festive clothing in deep reds, greens and creams. Light the group with a soft key light from the front and let the background glow warmly, keeping the light on skin neutral.
  ```

### 3. `fam-004` — Студийн сонгодог хөрөг
- **name_mn:** Студийн сонгодог хөрөг
- **name_en:** Classic Studio Portrait
- **description_mn:** Мэргэжлийн студийн гэрэлтэй, энгийн фонтой цэвэрхэн гэр бүлийн хөрөг.
- **description_en:** A clean family portrait with professional studio lighting and a simple backdrop.
- **output_ratio:** 4:3 · **sort_order:** 4 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `large soft box from the front-left`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera at chest height. Place a cream linen sofa in front of a seamless warm-grey studio backdrop with a gentle light falloff toward the edges. Light the group with a large soft box from the front-left and a subtle fill from the right, with no harsh shadows. Dress everyone in coordinated neutral tones of white, beige and soft grey, and keep the light on skin neutral.
  ```

### 4. `fam-005` — Скандинав өглөө
- **name_mn:** Скандинав өглөө
- **name_en:** Scandinavian Morning
- **description_mn:** Цайвар модон эдлэл, ургамал бүхий гэгээлэг Скандинав маягийн өрөөнд өглөөний зураг.
- **description_en:** A bright morning portrait in a Scandinavian-style room with light wood and plants.
- **output_ratio:** 4:3 · **sort_order:** 5 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a bright Scandinavian living room with a light linen sofa, pale oak floors, white walls and a few green plants. Let soft, diffused morning daylight fill the room from a large window. Keep the palette airy and natural, and keep the light on skin neutral.
  ```

### 5. `fam-006` — Номын сантай танхим
- **name_mn:** Номын сантай танхим
- **name_en:** Library Lounge
- **description_mn:** Арьсан буйдан, номын тавиуртай, дулаан гэрэлтэй сонгодог танхимд гэр бүлийн хөрөг.
- **description_en:** A family portrait in a classic lounge with a leather sofa and bookshelves.
- **output_ratio:** 4:3 · **sort_order:** 6 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a classic home library with a deep brown leather chesterfield sofa, floor-to-ceiling wooden bookshelves and a brass reading lamp. Light the group with soft window light from the side and a warm lamp glow in the background. Dress everyone in smart-casual clothes in navy, camel and cream, and keep the light on skin neutral.
  ```

### 6. `fam-007` — Хаврын цэцэг
- **name_mn:** Хаврын цэцэг
- **name_en:** Spring Blossoms
- **description_mn:** Цонхны дэргэд хаврын цэцэгстэй, цайвар өнгөтэй гэгээлэг гэр бүлийн зураг.
- **description_en:** A light, airy family photo with spring flowers by the window.
- **output_ratio:** 4:3 · **sort_order:** 7 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a sunlit living room with a soft white sofa, vases of fresh tulips and cherry blossom branches, and sheer curtains. Let bright spring daylight pour gently through the window. Dress everyone in pastel spring clothing, and keep the light on skin neutral.
  ```

### 7. `fam-008` — Намрын дулаан
- **name_mn:** Намрын дулаан
- **name_en:** Cozy Autumn
- **description_mn:** Сүлжмэл хөнжил, намрын өнгөтэй дулаахан өрөөнд гэр бүлийн зураг.
- **description_en:** A warm family photo in a cosy room with knit throws and autumn colours.
- **output_ratio:** 4:3 · **sort_order:** 8 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a cosy living room in autumn, with chunky knit throws on the sofa, a few pumpkins and dried leaves on a side table, and golden trees visible through the window. Light the group with soft late-afternoon window light. Dress everyone in knitwear in rust, mustard and warm brown, and keep the light on skin neutral.
  ```

### 8. `fam-009` — Хотын гэрэлт үдэш
- **name_mn:** Хотын гэрэлт үдэш
- **name_en:** City Lights Evening
- **description_mn:** Хотын гэрлүүд харагдах том цонхтой орон сууцанд үдшийн гэр бүлийн зураг.
- **description_en:** An evening family photo in an apartment with a large window over the city lights.
- **output_ratio:** 4:3 · **sort_order:** 9 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `warm, soft key light from the front`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a modern high-rise apartment at dusk, with floor-to-ceiling windows showing softly blurred city lights behind the sofa. Light the group with a warm, soft key light from the front so faces stay clearly lit against the evening sky. Dress everyone in elegant evening clothing in dark tones, and keep the light on skin neutral.
  ```

### 9. `fam-010` — 70-аад оны ретро
- **name_mn:** 70-аад оны ретро
- **name_en:** 70s Retro Living Room
- **description_mn:** 1970-аад оны хэв маягтай зочны өрөө, хальсан зургийн өнгө аястай гэр бүлийн зураг.
- **description_en:** A family photo in a 1970s-style living room with an analogue film look.
- **output_ratio:** 4:3 · **sort_order:** 10 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `null`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Set the portrait in a 1970s living room with a mustard velvet sofa, wood-panelled walls, a shag rug and a vintage lamp. Give the image the warm colours and gentle grain of 35mm film from that era. Dress everyone in 70s-inspired clothing in orange, brown and cream, and keep the light on skin neutral.
  ```

### 10. `fam-011` — Ижил пижамтай өглөө
- **name_mn:** Ижил пижамтай өглөө
- **name_en:** Matching Pajamas Morning
- **description_mn:** Бүгд ижил пижамтай, амралтын өдрийн өглөөний хөгжилтэй гэр бүлийн зураг.
- **description_en:** A playful weekend-morning family photo in matching pajamas.
- **output_ratio:** 4:3 · **sort_order:** 11 · **Суудал:** sofa
- **group_seat:** `sofa` · **group_light:** `window`
- **internal_prompt:**
  ```
  Photograph the sofa straight on with a level camera. Dress everyone in matching soft cotton pajamas in a red-and-white check pattern. Set the portrait in a bright, homely living room on a weekend morning, with cushions, a cosy blanket and mugs on a low table kept below knee height. Use soft morning window light, and keep the light on skin neutral.
  ```

### 11. `fam-012` — Монгол гэрт
- **name_mn:** Монгол гэрт
- **name_en:** Inside the Ger
- **description_mn:** Уламжлалт хээтэй тавилга бүхий Монгол гэрийн дотор, дээлтэй гэр бүлийн хөрөг.
- **description_en:** A family portrait in deel inside a traditional Mongolian ger.
- **output_ratio:** 4:3 · **sort_order:** 12 · **Суудал:** painted wooden bench
- **group_seat:** `painted wooden bench` · **group_light:** `soft daylight from the toono roof ring`
- **internal_prompt:**
  ```
  Photograph the painted wooden bench straight on with a level camera. Set the portrait inside a traditional Mongolian ger, with orange-painted wooden furniture decorated with classic patterns, felt walls, colourful hanging textiles and a carpet on the floor. Dress everyone in traditional Mongolian deel. Let soft daylight fall from the open toono roof ring above, with warm fill from the room, and keep the light on skin neutral.
  ```

### 12. `fam-013` — Тал нутгийн алтан цаг
- **name_mn:** Тал нутгийн алтан цаг
- **name_en:** Steppe Golden Hour
- **description_mn:** Нар жаргахын алтан гэрэлд, ард нь гэр харагдах уудам тал нутагт гэр бүлийн зураг.
- **description_en:** A family photo on the open steppe at golden hour, with a ger in the distance.
- **output_ratio:** 4:3 · **sort_order:** 13 · **Суудал:** wooden bench
- **group_seat:** `wooden bench` · **group_light:** `warm, low sunlight from the side`
- **internal_prompt:**
  ```
  Photograph the wooden bench straight on with a level camera. Set the portrait on the open Mongolian steppe at golden hour, with rolling green hills and a white ger softly out of focus in the distance. Light the group with warm, low sunlight from the side and a soft fill so no face falls into shadow. Dress everyone in casual outdoor clothing in earthy tones, and keep the light on skin neutral.
  ```

### 13. `fam-014` — Зуны цэцэрлэгт хүрээлэн
- **name_mn:** Зуны цэцэрлэгт хүрээлэн
- **name_en:** Summer Park
- **description_mn:** Ногоон модтой, нарлаг зуны цэцэрлэгт хүрээлэнд гэр бүлийн зураг.
- **description_en:** A family photo in a sunny summer park among green trees.
- **output_ratio:** 4:3 · **sort_order:** 14 · **Суудал:** park bench
- **group_seat:** `park bench` · **group_light:** `soft open shade`
- **internal_prompt:**
  ```
  Photograph the park bench straight on with a level camera. Set the portrait in a leafy city park in summer, with lush green trees and dappled sunlight softly blurred in the background. Place the group in open shade so the light on faces is even and soft. Dress everyone in light summer clothing in white, blue and soft green, and keep the light on skin neutral.
  ```

### 14. `fam-015` — Нарсан ойн байшин
- **name_mn:** Нарсан ойн байшин
- **name_en:** Forest Cabin
- **description_mn:** Нарсан ойн дундах модон байшингийн өмнө, байгалийн өнгө аястай гэр бүлийн зураг.
- **description_en:** A family photo in front of a log cabin in a pine forest.
- **output_ratio:** 4:3 · **sort_order:** 15 · **Суудал:** log bench
- **group_seat:** `log bench` · **group_light:** `soft daylight filtering through the trees`
- **internal_prompt:**
  ```
  Photograph the log bench straight on with a level camera. Set the portrait in front of a wooden cabin in a pine forest, with tall pines and soft forest light in the background. Light the group with soft, diffused daylight filtering through the trees. Dress everyone in flannel shirts, knitwear and outdoor jackets in forest green, red and brown, and keep the light on skin neutral.
  ```

### 15. `fam-016` — Хөвсгөлийн эрэг
- **name_mn:** Хөвсгөлийн эрэг
- **name_en:** Lake Khövsgöl Shore
- **description_mn:** Хөх ус, уулс харагдах Хөвсгөл нуурын эрэг дээр гэр бүлийн зураг.
- **description_en:** A family photo on the shore of Lake Khövsgöl, with blue water and mountains behind.
- **output_ratio:** 4:3 · **sort_order:** 16 · **Суудал:** driftwood bench
- **group_seat:** `driftwood bench` · **group_light:** `soft late-morning daylight`
- **internal_prompt:**
  ```
  Photograph the driftwood bench straight on with a level camera. Set the portrait on the pebbly shore of Lake Khövsgöl, with clear blue water, larch-covered mountains and a bright sky softly out of focus behind. Light the group with soft late-morning daylight, using a gentle fill so faces are evenly lit. Dress everyone in relaxed outdoor clothing in white, navy and sand tones, and keep the light on skin neutral.
  ```

### 16. `fam-017` — Өвлийн цасан үлгэр
- **name_mn:** Өвлийн цасан үлгэр
- **name_en:** Winter Wonderland
- **description_mn:** Цасанд хучигдсан модтой, үлгэрийн мэт өвлийн байгальд гэр бүлийн зураг.
- **description_en:** A family photo in a fairy-tale winter landscape with snow-covered trees.
- **output_ratio:** 4:3 · **sort_order:** 17 · **Суудал:** wooden bench
- **group_seat:** `wooden bench` · **group_light:** `soft, overcast winter daylight`
- **internal_prompt:**
  ```
  Photograph the wooden bench straight on with a level camera. Set the portrait in a snowy winter forest, with snow-covered pine trees and gently falling snowflakes softly blurred in the background. Light the group with soft, overcast winter daylight and a warm fill so faces don't look cold or blue. Dress everyone in warm winter coats, knitted hats and scarves in cream, red and grey, and keep the light on skin neutral.
  ```

### 17. `fam-018` — Ордны сонгодог хөрөг
- **name_mn:** Ордны сонгодог хөрөг
- **name_en:** Grand Formal Portrait
- **description_mn:** Тансаг танхимд, албан ёсны хувцастай, сонгодог маягийн гэр бүлийн хөрөг.
- **description_en:** A classic formal family portrait in an elegant grand hall.
- **output_ratio:** 4:3 · **sort_order:** 18 · **Суудал:** tufted settee
- **group_seat:** `tufted settee` · **group_light:** `soft window light from one side`
- **internal_prompt:**
  ```
  Photograph the tufted settee straight on with a level camera. Set the portrait in an elegant grand hall with tall windows, heavy drapes, a crystal chandelier and a deep green velvet settee. Light the group with soft, painterly window light from one side and a gentle fill, in the spirit of classic portrait photography. Dress everyone in formal attire in black, ivory and deep jewel tones, and keep the light on skin neutral.
  ```

### 18. `fam-019` — Кафены булан
- **name_mn:** Кафены булан
- **name_en:** Café Corner
- **description_mn:** Дулаахан, тохилог кафены буланд, амралтын өдрийн гэр бүлийн зураг.
- **description_en:** A relaxed weekend family photo in a cosy café corner.
- **output_ratio:** 4:3 · **sort_order:** 19 · **Суудал:** café banquette
- **group_seat:** `café banquette` · **group_light:** `soft daylight from the café window`
- **internal_prompt:**
  ```
  Photograph the café banquette straight on with a level camera. Set the portrait in a cosy neighbourhood café with a green leather banquette, warm wooden tables kept below knee height, hanging pendant lights and shelves of plants. Light the group with soft daylight from the café window and a warm ambient glow. Dress everyone in casual weekend clothing, and keep the light on skin neutral.
  ```

### 19. `fam-020` — Хөдөөгийн байшингийн үүдэнд
- **name_mn:** Хөдөөгийн байшингийн үүдэнд
- **name_en:** Countryside Porch
- **description_mn:** Хөдөөгийн модон байшингийн үүдэнд, зуны үдшийн дулаан гэрэлд гэр бүлийн зураг.
- **description_en:** A family photo on a countryside wooden porch in warm summer-evening light.
- **output_ratio:** 4:3 · **sort_order:** 20 · **Суудал:** porch bench
- **group_seat:** `porch bench` · **group_light:** `warm, low summer-evening sun`
- **internal_prompt:**
  ```
  Photograph the porch bench straight on with a level camera. Set the portrait on the wooden front porch of a countryside house, with painted railings, potted flowers and green fields beyond. Light the group with warm, low summer-evening sun and a soft fill so every face is clearly lit. Dress everyone in simple linen and cotton clothing in white, denim and soft earth tones, and keep the light on skin neutral.
  ```

### 20. `fam-021` — Цэцгийн хүлэмж
- **name_mn:** Цэцгийн хүлэмж
- **name_en:** Greenhouse Garden
- **description_mn:** Ногоон ургамал, цэцэгсээр дүүрэн шилэн хүлэмжинд гэгээлэг гэр бүлийн зураг.
- **description_en:** A bright family photo in a glass greenhouse full of plants and flowers.
- **output_ratio:** 4:3 · **sort_order:** 21 · **Суудал:** garden bench
- **group_seat:** `garden bench` · **group_light:** `bright, diffused daylight through the glass roof`
- **internal_prompt:**
  ```
  Photograph the garden bench straight on with a level camera. Set the portrait in a Victorian-style glass greenhouse filled with lush green plants, ferns and blooming flowers. Let bright, diffused daylight come through the glass roof so the light is soft and even. Dress everyone in fresh spring clothing in white, sage green and blush tones, and keep the light on skin neutral.
  ```

---

## DB-д оруулахын өмнө

1. Жишээ зураг үүсгэж R2-д хадгалах (`example_output`, `example_inputs`) → дараа нь `is_active = true`.
2. `group_seat`, `group_light`-ийг preset бүрийн доор бичсэнээр оруулах (баганууд `0030`-аар 2026-11-28-нд нэмэгдсэн). `ai_model`-ийг админ хуудасны "AI модель" жагсаалтаас `gpt-image-2.6-sunburst` гэж сонгоно.
3. Үнэ, `sort_order`-ыг бизнесийн шийдвэрээр баталгаажуулах.
4. `fam-001`-ийн ⚠️ тэмдэглэсэн `required_max` засварыг хамт оруулж болно (`name_en`, `description_en` 2026-11-28-нд засагдсан).
