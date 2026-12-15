# FAMILY PORTRAIT ENGINE V2

## Database-Driven Wardrobe, Anatomical Realism and Group Portrait Generation

**Version:** 2.0  
**Status:** Implementation specification  
**Scope:** Family portrait generation pipeline  
**Priority:** High  
**Implementation language:** TypeScript + existing database migration system  
**Target presets:** fam-001 through fam-021  
**Target category:** cat-family

---

# 1. Agent Instructions

You are responsible for implementing this specification in the existing codebase.

Do not merely explain the implementation or produce pseudocode.

Inspect the repository, implement the necessary changes, create database migrations, update application types, integrate the configuration into the existing generation pipeline, and add appropriate tests.

Follow the repository's existing conventions, architecture, package manager, database tooling, naming conventions, and testing framework.

Read this entire document before modifying any files.

## Execution requirements

1. Inspect the existing codebase.
2. Identify all relevant database and generation paths.
3. Produce a short implementation plan.
4. Implement database migrations.
5. Implement preset wardrobe configurations.
6. Update TypeScript types and runtime validation.
7. Update all relevant database queries and generation call sites.
8. Refactor the group portrait prompt builder.
9. Add automated tests.
10. Run available type checking, linting and tests.
11. Report what changed and any remaining risks.

Do not stop after producing the plan if implementation is possible.

Do not modify unrelated functionality.

Do not run paid image generation requests or apply migrations to production without explicit authorization.

Use a local or authorized development database for migration testing.

---

# 2. Background

The application generates professional family portraits from separate user-uploaded reference photographs.

Each uploaded image represents a specific person.

The user selects:

- A portrait preset.
- The reference images.
- The number of people.
- The horizontal placement of each person.
- Whether each person is seated or standing.

The application generates a single photorealistic group portrait.

The existing implementation supports:

- Group layouts.
- Reference attachment ordering.
- Front and back rows.
- Relative horizontal placement.
- Preset-specific scene prompts.
- Preset-specific seating furniture.
- Identity preservation.
- Multi-person portrait generation.

The existing system has two important quality problems.

## 2.1. Wardrobe preservation problem

The current prompt allows the image generation model to decide whether reference clothing is appropriate.

As a result, professional studio portraits may retain:

- Baseball caps.
- Backpacks.
- Backpack straps.
- Outdoor jackets.
- Sportswear.
- Casual T-shirts.
- Printed text.
- Brand logos.
- Hiking equipment.
- Uncoordinated everyday clothing.

This is especially undesirable for formal and semi-formal studio portraits.

The images uploaded by customers are primarily identity references.

They are not necessarily wardrobe references.

The new system must explicitly separate identity preservation from wardrobe styling.

## 2.2. Anatomical proportion problem

Mixed seated and standing group portraits may exhibit:

- Oversized heads.
- Shortened torsos.
- Compressed shoulders.
- Unnaturally short necks.
- Excessive forward leaning.
- Disconnected arms and shoulders.
- Artificially aligned head heights.
- Incorrect perspective between rows.
- Standing subjects appearing physically compressed behind furniture.
- Tight framing that encourages unnatural poses.
- Children being rendered with adult proportions.

The prompt builder must provide more precise physical and photographic instructions without introducing unnecessary repetition.

---

# 3. Primary Goal

Build a database-driven family portrait generation system where each source of information has a clearly defined responsibility.

| Source | Responsibility |
|---|---|
| Reference images | Personal identity |
| Layout coordinates | Subject placement |
| Layout row | Seated or standing |
| Preset internal_prompt | Camera, environment, lighting |
| Preset group_seat | Physical seating furniture |
| Preset group_wardrobe | Clothing and styling |
| Global prompt builder | Anatomy, framing, realism |
| Existing provider configuration | Model and output settings |

The final image should resemble a new professional photograph of the actual reference people.

It should not resemble a collage of the uploaded photographs.

---

# 4. Generation Priorities

Use the following priority hierarchy when designing instructions.

## P0 — Mandatory

- Correct number of people.
- Correct attachment-to-person mapping.
- Correct facial identities.
- No duplicated identities.
- No missing reference people.
- No unrelated additional people.
- Correct seated and standing assignments.

## P1 — Critical quality

- Correct horizontal placement.
- Accurate relative positioning.
- Recognizable individual facial features.
- Preserved apparent age.
- Preserved individual complexion.
- Natural anatomical proportions.
- Correct preset wardrobe compliance.

## P2 — Photographic quality

- Consistent perspective.
- Natural depth between rows.
- Realistic body posture.
- Comfortable camera framing.
- Anatomically coherent hands and arms.
- Shared light direction.
- Realistic furniture interaction.

## P3 — Artistic direction

- Coordinated clothing.
- Appropriate expressions.
- Environment fidelity.
- Fabric textures.
- Color harmony.
- Professional photographic finish.

Do not sacrifice identity or body proportions to satisfy decorative styling.

---

# 5. Repository Discovery

Before implementing changes, locate the actual files responsible for:

- `GroupLayout`
- `GroupPerson`
- `GroupScene`
- `GROUP_BACK_ROW_MAX_Y`
- `buildGroupGeneration`
- Group prompt composition
- Preset database access
- Preset serialization
- Preset admin create/update operations
- Image generation provider calls
- Order creation
- Background generation jobs
- Retry and regeneration jobs
- Database migration files
- Database-generated TypeScript types
- Seed data
- Test utilities

Search the repository for:

```text
buildGroupGeneration
GroupScene
GroupLayout
group_seat
internal_prompt
example_output_prompt
GROUP_BACK_ROW_MAX_Y
uploadUrls
imageUrls
scenePrompt
```

Trace the complete data flow from database preset retrieval to the actual provider request.

Do not assume file paths or database table names without inspecting the repository.

The following examples use `public.presets` as a placeholder. Replace it with the actual schema and table name discovered in the project.

---

# 6. Non-Negotiable Compatibility Requirements

Preserve the existing public API where possible:

```ts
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
}): {
  imageUrls: string[];
  prompt: string;
}
```

Preserve:

- Existing upload order.
- Existing reference numbering.
- Existing group layout schema.
- Existing provider request format.
- Existing model selection.
- Existing output ratio handling.
- Existing order and payment behavior.
- Existing generation lifecycle.
- Existing pricing.
- Existing active/inactive preset states.
- Existing required upload counts.

Do not:

- Change the image model.
- Introduce additional paid generation calls.
- Change customer billing.
- Introduce a new external AI provider.
- Change the group layout UI unnecessarily.
- Add automatic face recognition.
- Add demographic classification.
- Introduce a second generation pass.
- Change unrelated categories.
- Rewrite unrelated application architecture.

The new wardrobe system must work within the existing single-generation architecture.

---

# 7. Database Schema

## 7.1. Add a nullable JSONB column

Add the following column to the existing preset table:

```sql
group_wardrobe JSONB NULL
```

Example:

```sql
ALTER TABLE public.presets
ADD COLUMN IF NOT EXISTS group_wardrobe JSONB;
```

Use the project's established migration conventions.

Do not edit previously applied migrations.

Create a new versioned migration.

The new column must be nullable for backward compatibility.

Do not assign a global database default of `"replace"`.

Presets outside the family category must not be affected.

## 7.2. Column documentation

Add an appropriate database comment when supported:

```sql
COMMENT ON COLUMN public.presets.group_wardrobe IS
'Server-side wardrobe policy for group portrait generation. Defines mode, dress code, styling direction, color palette and excluded garments.';
```

## 7.3. Database validation

Add a database constraint appropriate to the existing project.

At minimum:

- NULL is valid.
- A non-null value must be a JSON object.
- A non-null configuration must contain a valid string mode.
- Allowed modes are `replace`, `adaptive`, and `preserve`.
- Optional text properties must be strings when present.
- Optional palette and exclude properties must be arrays when present.

Example PostgreSQL constraint:

```sql
ALTER TABLE public.presets
ADD CONSTRAINT presets_group_wardrobe_valid
CHECK (
  group_wardrobe IS NULL
  OR (
    jsonb_typeof(group_wardrobe) = 'object'

    AND group_wardrobe ? 'mode'

    AND jsonb_typeof(group_wardrobe->'mode') = 'string'

    AND (group_wardrobe->>'mode') IN (
      'replace',
      'adaptive',
      'preserve'
    )

    AND (
      NOT (group_wardrobe ? 'dressCode')
      OR jsonb_typeof(group_wardrobe->'dressCode') = 'string'
    )

    AND (
      NOT (group_wardrobe ? 'direction')
      OR jsonb_typeof(group_wardrobe->'direction') = 'string'
    )

    AND (
      NOT (group_wardrobe ? 'palette')
      OR jsonb_typeof(group_wardrobe->'palette') = 'array'
    )

    AND (
      NOT (group_wardrobe ? 'exclude')
      OR jsonb_typeof(group_wardrobe->'exclude') = 'array'
    )
  )
);
```

Ensure the constraint migration follows the repository's approach to repeatability and migration tracking.

Perform additional validation of array contents at the application boundary.

Do not introduce a database extension solely for JSON schema validation.

---

# 8. Wardrobe Configuration Schema

Implement the following TypeScript model or an equivalent compatible model.

```ts
export type WardrobeMode =
  | "replace"
  | "adaptive"
  | "preserve";

export interface GroupWardrobe {
  mode: WardrobeMode;

  dressCode?: string;

  direction?: string;

  palette?: string[];

  exclude?: string[];
}

export interface GroupScene {
  seat: string | null;

  wardrobe?: GroupWardrobe | null;
}
```

If `GroupScene` already contains additional fields, preserve them.

Avoid defining duplicate incompatible versions of the same interface.

## 8.1. Example configuration

```json
{
  "mode": "replace",
  "dressCode": "Refined semi-formal family studio attire.",
  "direction": "Use tailored shirts, elegant blouses, fine knitwear and understated blazers.",
  "palette": [
    "ivory",
    "navy",
    "light taupe",
    "muted blue"
  ],
  "exclude": [
    "baseball caps",
    "backpacks",
    "sportswear",
    "casual T-shirts"
  ]
}
```

## 8.2. Runtime validation

Use the project's existing validation library if one exists.

Do not introduce a new dependency unnecessarily.

Validate:

- `mode`: valid enum.
- `dressCode`: optional non-empty trimmed string.
- `direction`: optional non-empty trimmed string.
- `palette`: optional array of non-empty trimmed strings.
- `exclude`: optional array of non-empty trimmed strings.

Suggested limits:

| Property | Limit |
|---|---:|
| dressCode | 300 characters |
| direction | 2,000 characters |
| palette | 16 items |
| exclude | 32 items |
| Individual palette item | 100 characters |
| Individual exclude item | 150 characters |

Remove unnecessary whitespace.

Deduplicate repeated palette and exclusion items.

Reject invalid configuration during admin writes.

When reading legacy NULL configurations, use the backward-compatible fallback.

When encountering malformed non-null data at runtime:

- Do not blindly interpolate the raw value into the prompt.
- Record a sanitized configuration warning.
- Use a safe fallback according to existing error handling conventions.
- Never log customer images or signed upload URLs.

---

# 9. Wardrobe Modes

Implement three distinct wardrobe behaviors.

## 9.1. Replace

```json
{
  "mode": "replace"
}
```

Purpose:

The reference photographs establish personal identity, not clothing.

Every person must receive a newly styled outfit appropriate to the selected preset.

Requirements:

- Replace the original reference clothing.
- Use the configured dress code.
- Apply the configured styling direction.
- Follow the coordinated palette.
- Remove unrelated accessories.
- Exclude prohibited garments.
- Preserve individual body build.
- Preserve prescription eyewear.
- Preserve meaningful personal and cultural features.
- Use appropriate clothing for the person's apparent age.
- Do not change identity to accommodate styling.

The generated prompt must not contain conditional preservation language in this mode.

Forbidden examples:

```text
Keep the original outfit if it suits the scene.

Retain appropriate reference clothing.

Preserve the reference outfit when possible.
```

Required intent:

```text
Replace the original clothing of every reference person.
Dress each person in a newly selected outfit specifically
styled for this portrait session.
```

## 9.2. Adaptive

```json
{
  "mode": "adaptive"
}
```

Purpose:

Maintain suitable garments only when they satisfy the intended dress code.

Requirements:

- Retain a garment only when it satisfies the configured style.
- Replace anything unsuitable.
- Replace unclear or incomplete clothing.
- Ensure seasonal and environmental suitability.
- Coordinate the group wardrobe.

This is the fallback mode for missing legacy configurations.

## 9.3. Preserve

```json
{
  "mode": "preserve"
}
```

Purpose:

Preserve original reference clothing when a preset intentionally requires it.

Requirements:

- Preserve the original garments.
- Preserve visible colors.
- Preserve recognizable visible garment details.
- Reconstruct missing portions naturally.
- Adapt fabric lighting and folds to the new scene.

Do not append replace-mode instructions in preserve mode.

Do not append generic accessory-removal instructions that would contradict preservation.

---

# 10. Database Preset Backfill

Create a versioned data migration that populates `group_wardrobe` for all 21 existing family presets.

Target only:

```text
category_id = cat-family
```

And the explicit IDs:

```text
fam-001
fam-002
fam-003
fam-004
fam-005
fam-006
fam-007
fam-008
fam-009
fam-010
fam-011
fam-012
fam-013
fam-014
fam-015
fam-016
fam-017
fam-018
fam-019
fam-020
fam-021
```

Include inactive presets.

Do not activate inactive presets.

Do not change any other columns during this backfill.

Use the configuration catalog in section 11 as the canonical initial wardrobe data.

The following fields must remain unchanged:

```text
id
category_id
name_mn
name_en
description_mn
description_en
internal_prompt
example_output_prompt
example_output
example_inputs
group_seat
price_mnt
output_ratio
steps
eta_min
warnings_mn
ai_model
is_active
required_min
required_max
sort_order
public_discount_pct
created_at
```

Do not replace entire preset records.

Do not delete and reinsert presets.

Do not use a generic global wardrobe configuration for every preset.

Prefer a single parameterized or set-based SQL update using a values table, JSONB recordset, or another established project convention.

Example pattern:

```sql
WITH wardrobe_data(id, config) AS (
  VALUES
    (
      'fam-001',
      '{"mode":"replace"}'::jsonb
    ),
    (
      'fam-002',
      '{"mode":"replace"}'::jsonb
    )
)
UPDATE public.presets AS p
SET group_wardrobe = w.config
FROM wardrobe_data AS w
WHERE p.id = w.id
  AND p.category_id = 'cat-family'
  AND p.group_wardrobe IS NULL;
```

The actual migration must include the complete configurations from section 11.

Preserve subsequent administrator edits during repeated data initialization.

If the project has separate seed files:

- Update the appropriate seed source.
- Ensure newly initialized databases receive the same configurations.
- Ensure migration and seed ordering work correctly.
- Avoid duplicate runtime configuration sources.

The database must remain the runtime source of truth.

Do not hardcode preset IDs in the runtime prompt builder.

---

# 11. Canonical Wardrobe Configuration Catalog

Use the following JSON object as the source data for the initial database migration.

All 21 existing family presets intentionally use `replace` mode.

The style is inferred from the intended environment and the existing example-generation wardrobe direction.

Do not copy example-specific family members, ages, genders, or fixed person counts into the production generation prompt.

```json
{
  "fam-001": {
    "mode": "replace",
    "dressCode": "Polished smart-casual clothing for a warm, professionally photographed family portrait at home.",
    "direction": "Choose comfortable, well-fitted cotton shirts, soft collared shirts, understated cardigans, fine knitted sweaters, elegant casual blouses and relaxed tailored trousers. Use natural fabrics and soft textures. The family should look thoughtfully dressed for a meaningful photograph at home rather than dressed for a business meeting. Give children comfortable, neatly coordinated age-appropriate outfits.",
    "palette": [
      "ivory",
      "warm cream",
      "soft navy",
      "light blue",
      "muted sage green",
      "warm beige"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "outdoor jackets",
      "sportswear",
      "sleepwear",
      "graphic T-shirts",
      "visible logos",
      "printed slogans",
      "neon colors"
    ]
  },

  "fam-002": {
    "mode": "replace",
    "dressCode": "Clean Scandinavian-inspired elevated casual clothing with a light, minimalist aesthetic.",
    "direction": "Style each person in understated linen shirts, fine cotton blouses, soft knitwear, lightweight cardigans or minimalist dresses. Favor clean silhouettes and natural matte fabrics. Create gentle variation in tone and texture to separate individuals from the bright interior and ivory sofa. Avoid making everyone wear identical white clothing.",
    "palette": [
      "soft ivory",
      "oatmeal",
      "warm white",
      "sand beige",
      "pale gray",
      "dusty blue",
      "muted sage"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "outdoor equipment",
      "heavy jackets",
      "sportswear",
      "graphic T-shirts",
      "busy patterns",
      "large logos",
      "neon colors"
    ]
  },

  "fam-003": {
    "mode": "replace",
    "dressCode": "Warm, understated Japandi-inspired family clothing with relaxed elegance.",
    "direction": "Choose soft cashmere-style knitwear, textured cardigans, relaxed linen shirts, natural cotton blouses and softly tailored separates. Use warm earthy tones with subtle variations in fabric texture. The styling should feel intimate, comfortable and refined without appearing overly formal. Maintain enough contrast against the oatmeal sofa and wooden interior.",
    "palette": [
      "warm cream",
      "camel",
      "oatmeal",
      "chocolate brown",
      "mushroom taupe",
      "muted olive",
      "soft beige"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "technical jackets",
      "athletic clothing",
      "graphic T-shirts",
      "shiny synthetic fabrics",
      "large logos",
      "high-contrast patterns"
    ]
  },

  "fam-004": {
    "mode": "replace",
    "dressCode": "Refined formal occasion clothing for a premium luxury family portrait.",
    "direction": "Select sophisticated tailored suits, well-structured blazers, crisp dress shirts, elegant formal dresses, refined blouses and carefully tailored separates. Use premium-looking wool, silk, crepe and restrained satin textures. Add subtle, tasteful accessories only where appropriate. Keep the styling luxurious and individually composed rather than matching business uniforms. Children wear age-appropriate formal occasion clothing.",
    "palette": [
      "deep navy",
      "charcoal gray",
      "champagne",
      "ivory",
      "warm taupe",
      "soft cream",
      "muted gold"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "casual T-shirts",
      "hoodies",
      "sportswear",
      "windbreakers",
      "distressed denim",
      "large logos",
      "excessive jewelry",
      "wedding gowns"
    ]
  },

  "fam-005": {
    "mode": "replace",
    "dressCode": "Light, elegant summer countryside clothing for a romantic wildflower family portrait.",
    "direction": "Choose breathable linen shirts, lightweight cotton blouses, softly flowing summer dresses, relaxed tailored trousers and lightweight cardigans. Use soft natural fabrics with believable summer drape. Coordinate delicate colors with the meadow without dressing everyone in identical floral patterns. Keep the wardrobe timeless, light and comfortable. Children wear natural, comfortable summer clothing.",
    "palette": [
      "warm ivory",
      "light beige",
      "pale lavender",
      "muted blush pink",
      "soft butter yellow",
      "dusty blue",
      "light sage green"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "hiking equipment",
      "heavy outerwear",
      "winter clothing",
      "sportswear",
      "large logos",
      "graphic T-shirts",
      "neon colors",
      "busy floral prints"
    ]
  },

  "fam-006": {
    "mode": "replace",
    "dressCode": "Authentic traditional Mongolian deels appropriate for a dignified summer family portrait on the Mongolian steppe.",
    "direction": "Dress every person in a recognizable traditional Mongolian deel with a properly constructed high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and realistic fabric construction. Use naturally fitted traditional sashes where appropriate and restrained woven decorative trim. Select breathable summer-weight fabrics and give each person a different but harmonious color. Preserve the authentic Mongolian garment silhouette and age-appropriate tailoring. Avoid theatrical costume styling and keep faces unobstructed.",
    "palette": [
      "deep traditional blue",
      "burgundy",
      "forest green",
      "sky blue",
      "muted gold",
      "warm ivory"
    ],
    "exclude": [
      "Western business suits",
      "Western casual T-shirts",
      "hoodies",
      "baseball caps",
      "backpacks",
      "sportswear",
      "oversized ceremonial headwear",
      "fantasy costumes",
      "incorrect non-Mongolian garment silhouettes",
      "excessive metallic decoration"
    ]
  },

  "fam-007": {
    "mode": "replace",
    "dressCode": "Refined outdoor smart-casual clothing for a comfortable summer mountain family portrait.",
    "direction": "Choose lightweight outdoor jackets, natural cotton overshirts, soft knitted layers, casual collared shirts and understated cardigans appropriate for a cool mountain meadow. Use practical but polished silhouettes and natural earthy fabrics. The family should look prepared for a pleasant countryside outing rather than an expedition. Children may wear neatly coordinated lightweight jackets or comfortable plain sweaters.",
    "palette": [
      "dark olive",
      "natural brown",
      "warm beige",
      "soft cream",
      "muted blue",
      "forest green",
      "stone gray"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "hiking harnesses",
      "visible equipment straps",
      "high-visibility workwear",
      "bulky expedition clothing",
      "winter parkas",
      "large logos",
      "neon sportswear"
    ]
  },

  "fam-008": {
    "mode": "replace",
    "dressCode": "Fresh, relaxed and polished lakeside summer family clothing.",
    "direction": "Use breathable linen button-up shirts, lightweight cotton blouses, natural summer dresses, relaxed trousers and soft lightweight cardigans appropriate for a cool lakeside breeze. Create an elegant travel-portrait aesthetic with subtle marine-inspired colors. Keep the styling understated and comfortable rather than nautical costume styling or beachwear.",
    "palette": [
      "pale blue",
      "warm white",
      "soft turquoise",
      "light cream",
      "muted navy",
      "sand beige",
      "soft gray"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "life jackets",
      "swimwear",
      "heavy winter clothing",
      "athletic uniforms",
      "graphic T-shirts",
      "large logos",
      "novelty nautical costumes"
    ]
  },

  "fam-009": {
    "mode": "replace",
    "dressCode": "Elegant authentic Mongolian deels in warm earth tones for a cinematic Gobi sunset portrait.",
    "direction": "Dress every person in an authentic Mongolian deel with a high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and naturally fitted traditional sashes where appropriate. Use realistic woven fabrics, restrained decorative borders and subtle embroidery. Coordinate warm desert-inspired colors while retaining enough contrast against the golden sand dunes. Use distinct harmonious outfits and age-appropriate traditional tailoring. Keep the styling dignified and culturally authentic rather than theatrical.",
    "palette": [
      "deep brown",
      "muted terracotta",
      "warm ivory",
      "sand beige",
      "burnt copper",
      "muted gold",
      "dark chocolate"
    ],
    "exclude": [
      "Western casual clothing",
      "Western business suits",
      "baseball caps",
      "backpacks",
      "sportswear",
      "oversized ceremonial headwear",
      "fantasy desert costumes",
      "excessive gold decoration",
      "unrelated ethnic costume elements",
      "neon colors"
    ]
  },

  "fam-010": {
    "mode": "replace",
    "dressCode": "Traditional Mongolian family celebration clothing appropriate for a portrait in the khoimor of a ger.",
    "direction": "Dress every person in an authentic, carefully tailored Mongolian deel with a high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and traditional sashes where appropriate. Use elegant woven fabrics, restrained decorative borders and subtle traditional patterns. Coordinate deeper jewel tones with lighter accents while maintaining separation from the orange-red painted furniture. Children wear properly scaled, age-appropriate traditional Mongolian deels. Keep faces and distinctive personal features unobstructed.",
    "palette": [
      "deep navy",
      "rich burgundy",
      "dark teal",
      "soft sky blue",
      "golden beige",
      "muted traditional gold",
      "warm ivory"
    ],
    "exclude": [
      "Western casual clothing",
      "business suits",
      "baseball caps",
      "backpacks",
      "sportswear",
      "oversized ceremonial headwear",
      "fantasy costumes",
      "excessively ornate theatrical garments",
      "unrelated non-Mongolian garments"
    ]
  },

  "fam-011": {
    "mode": "replace",
    "dressCode": "Light, understated and elegant contemporary Mongolian deels for a bright white felt ger portrait.",
    "direction": "Dress each person in an authentic Mongolian deel with a recognizable high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and refined tailoring. Use light natural fabrics, minimalist embroidery and subtle decorative trim. Maintain individual tonal variation against the white felt interior through soft grays, muted colors and restrained sashes. Avoid dressing the entire family in identical ivory fabric. Preserve the traditional Mongolian construction while keeping the styling clean and contemporary.",
    "palette": [
      "light stone gray",
      "warm ivory",
      "soft cream",
      "pale champagne",
      "muted blue",
      "warm taupe",
      "subtle pale gold"
    ],
    "exclude": [
      "Western casual clothing",
      "Western suits",
      "baseball caps",
      "backpacks",
      "sportswear",
      "oversized ceremonial headwear",
      "heavy theatrical embroidery",
      "bright neon colors",
      "fantasy costumes"
    ]
  },

  "fam-012": {
    "mode": "replace",
    "dressCode": "Premium traditional Mongolian silk deels for a distinguished heritage family portrait.",
    "direction": "Dress every person in a refined authentic Mongolian deel made from realistic premium silk or restrained woven brocade. Maintain a properly constructed high collar, asymmetrical overlapping front closure, traditional fastenings, long sleeves and traditional sashes where appropriate. Incorporate elegant traditional motifs and controlled gold embroidery without overwhelming the portrait. Use rich, distinct jewel tones that remain visually separated from the vermilion furniture and gold interior details. Maintain authentic garment construction, dignified silhouettes and age-appropriate tailoring.",
    "palette": [
      "royal blue",
      "dark burgundy",
      "deep emerald",
      "rich teal",
      "dark sapphire",
      "restrained antique gold",
      "warm champagne"
    ],
    "exclude": [
      "Western casual clothing",
      "Western business suits",
      "baseball caps",
      "backpacks",
      "sportswear",
      "oversized ceremonial headwear",
      "fantasy royalty costumes",
      "excessive metallic decoration",
      "exaggerated jewelry",
      "theatrical fabric construction"
    ]
  },

  "fam-013": {
    "mode": "replace",
    "dressCode": "Refined semi-formal clothing for a professionally styled white studio family portrait.",
    "direction": "Create a polished, contemporary and timeless family wardrobe. Replace every original outfit with deliberately selected studio portrait clothing. For adult men, choose crisp collared Oxford shirts, tailored button-up shirts, fine-gauge knitwear layered over shirts, tailored trousers or understated unstructured blazers. For adult women, choose elegant blouses, refined knitwear, softly tailored dresses or polished separates. Give children comfortable, age-appropriate smart outfits. Balance light and darker garments across both rows to maintain visual separation from the white background and white upholstered bench. Keep the level of formality between smart casual and formal occasion wear. The family should look intentionally dressed for a professional studio appointment without appearing corporate, excessively formal or identically dressed.",
    "palette": [
      "soft ivory",
      "warm beige",
      "light taupe",
      "muted powder blue",
      "deep navy",
      "soft charcoal",
      "pale gray"
    ],
    "exclude": [
      "baseball caps",
      "casual sports hats",
      "backpacks",
      "backpack straps",
      "shoulder bags",
      "outdoor jackets",
      "windbreakers",
      "sportswear",
      "athletic jerseys",
      "casual crew-neck T-shirts",
      "hoodies",
      "graphic clothing",
      "visible brand logos",
      "printed text",
      "busy high-contrast patterns",
      "neon colors",
      "black-tie clothing",
      "wedding gowns"
    ]
  },

  "fam-014": {
    "mode": "replace",
    "dressCode": "Timeless classic formal clothing for a distinguished fine-art studio family portrait.",
    "direction": "Select impeccably tailored dark suits, crisp dress shirts, restrained ties where appropriate, elegant formal dresses, sophisticated blouses and structured formal separates. Use fine wool, matte silk, velvet and subtle textured fabrics. Maintain enough tonal separation between the dark garments, charcoal backdrop and upholstered bench. Use restrained jewelry and timeless silhouettes appropriate for a formal family heirloom photograph. Dress children in comfortable age-appropriate formal attire.",
    "palette": [
      "charcoal gray",
      "deep navy",
      "dark burgundy",
      "deep emerald green",
      "soft ivory",
      "classic white",
      "midnight blue"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "outdoor clothing",
      "casual T-shirts",
      "hoodies",
      "athletic wear",
      "distressed denim",
      "large logos",
      "bright novelty clothing",
      "excessive jewelry",
      "theatrical costumes"
    ]
  },

  "fam-015": {
    "mode": "replace",
    "dressCode": "Softly tailored, warm neutral semi-formal clothing for a premium beige studio portrait.",
    "direction": "Choose understated blazers, elegant collared shirts, cashmere-style cardigans, refined blouses, softly structured dresses and tailored trousers. Favor natural matte fabrics with subtle texture. Coordinate warm neutral colors with meaningful light-to-dark variation so individual bodies remain distinct from the taupe background and beige upholstered bench. Create quiet luxury through fit and material rather than visible branding.",
    "palette": [
      "warm taupe",
      "light cream",
      "caramel",
      "champagne beige",
      "soft ivory",
      "mushroom brown",
      "deep cocoa"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "windbreakers",
      "sportswear",
      "casual T-shirts",
      "hoodies",
      "large logos",
      "graphic prints",
      "neon colors",
      "overly shiny synthetic clothing"
    ]
  },

  "fam-016": {
    "mode": "replace",
    "dressCode": "Contemporary, polished editorial family clothing with coordinated muted pastel colors.",
    "direction": "Select modern softly tailored blazers, clean cotton shirts, elegant minimalist blouses, refined pastel dresses, tailored trousers and lightweight knitwear. Keep silhouettes contemporary, polished and individually styled. Introduce soft color accents without making everyone wear matching pastel uniforms. Maintain separation from the sage-green backdrop and cream architectural shapes. Children wear comfortable, age-appropriate cotton dresses, shirts or coordinated smart separates.",
    "palette": [
      "soft ivory",
      "dusty rose",
      "pale blue",
      "light gray",
      "muted sage green",
      "soft cream",
      "warm taupe",
      "subtle lavender"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "technical jackets",
      "sportswear",
      "casual graphic T-shirts",
      "hoodies",
      "large logos",
      "printed text",
      "neon colors",
      "busy patterns",
      "exaggerated fashion costumes"
    ]
  },

  "fam-017": {
    "mode": "replace",
    "dressCode": "Coordinated autumn smart-casual layers for a refined outdoor family portrait.",
    "direction": "Choose well-fitted wool jackets, elegant autumn coats, textured knitted sweaters, warm cardigans and softly wrapped scarves. Use realistic seasonal layering suitable for a cool autumn afternoon. Coordinate warm earthy colors with deeper contrasting tones that separate the family from golden leaves. Keep scarves below the chin and avoid excessive bulk around the neck and shoulders.",
    "palette": [
      "camel",
      "rust brown",
      "dark chocolate",
      "muted burgundy",
      "deep navy",
      "warm cream",
      "soft beige",
      "dark olive"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "summer beachwear",
      "sleeveless summer outfits",
      "graphic T-shirts",
      "bulky ski clothing",
      "technical expedition gear",
      "large logos",
      "neon sportswear"
    ]
  },

  "fam-018": {
    "mode": "replace",
    "dressCode": "Elegant, practical and realistically warm winter outerwear for a snowy outdoor family portrait.",
    "direction": "Dress every person in seasonally appropriate insulated winter coats, refined wool coats or understated winter parkas with naturally layered sweaters and soft knitted scarves. Maintain realistic cold-weather coverage and believable garment thickness without distorting shoulders or body proportions. Children wear warm, properly fitted insulated clothing. Coordinate darker and warmer colors against the snow. Keep scarves, collars and hoods positioned away from facial features.",
    "palette": [
      "dark navy",
      "charcoal",
      "warm cream",
      "dark olive",
      "muted red",
      "camel",
      "soft beige",
      "forest green"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "summer clothing",
      "short sleeves",
      "lightweight summer dresses",
      "uncovered summer outfits",
      "ski goggles",
      "face-covering scarves",
      "oversized hoods",
      "large logos",
      "neon ski clothing"
    ]
  },

  "fam-019": {
    "mode": "replace",
    "dressCode": "Elegant, softly coordinated spring clothing for a bright blossom garden portrait.",
    "direction": "Choose lightweight spring blazers, relaxed collared shirts, pastel cardigans, elegant cotton blouses, softly flowing dresses and tailored trousers. Use natural fabrics with gentle movement and realistic spring layering. Keep the clothing complementary to the blossoms without excessive floral patterns or uniformly pink outfits. Maintain clear subject separation against the pale flowers and white garden bench.",
    "palette": [
      "light beige",
      "pale blue",
      "blush pink",
      "soft cream",
      "pastel lavender",
      "muted sage",
      "warm ivory"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "heavy winter coats",
      "sportswear",
      "graphic T-shirts",
      "large logos",
      "busy floral patterns",
      "neon colors",
      "wedding gowns"
    ]
  },

  "fam-020": {
    "mode": "replace",
    "dressCode": "Elegant festive semi-formal indoor clothing for a warm family New Year portrait.",
    "direction": "Choose refined knitted sweaters over collared shirts, elegant cardigans, festive dresses, softly tailored separates and understated occasion clothing. Coordinate deep festive colors with warm neutrals and subtle textile richness. Keep the wardrobe sophisticated and celebratory without novelty costumes or matching holiday uniforms. Children wear age-appropriate festive dresses, sweaters or smart separates. Maintain visual distinction from the decorated evergreen tree and red ornaments.",
    "palette": [
      "forest green",
      "rich burgundy",
      "deep red",
      "warm cream",
      "dark navy",
      "champagne",
      "soft ivory"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "outdoor winter coats",
      "sportswear",
      "graphic T-shirts",
      "novelty holiday sweaters",
      "Santa costumes",
      "novelty hats",
      "large logos",
      "printed slogans",
      "excessive glitter"
    ]
  },

  "fam-021": {
    "mode": "replace",
    "dressCode": "Distinguished heritage-inspired formal and smart-tailored clothing for a classic private library portrait.",
    "direction": "Choose refined tweed blazers, tailored wool jackets, crisp dress shirts, understated waistcoats, elegant formal dresses, sophisticated blouses and classic tailored separates. Use textured natural fabrics and restrained accessories. Coordinate rich, sophisticated colors with lighter accents to separate each person from the dark walnut shelves and cognac leather sofa. Create a dignified, timeless family heirloom appearance without theatrical academic costumes.",
    "palette": [
      "dark brown",
      "dark olive",
      "charcoal",
      "deep navy",
      "warm ivory",
      "cream",
      "muted burgundy",
      "classic white"
    ],
    "exclude": [
      "baseball caps",
      "backpacks",
      "sportswear",
      "casual T-shirts",
      "hoodies",
      "outdoor windbreakers",
      "distressed denim",
      "large logos",
      "bright novelty clothing",
      "academic costumes",
      "excessive jewelry"
    ]
  }
}
```

---

# 12. Preset Data Integration

The new database field must reach every generation path that currently uses `group_seat`.

Find all relevant queries and mappings.

For example, a query currently selecting:

```ts
.select(`
  id,
  internal_prompt,
  group_seat,
  ai_model,
  output_ratio
`)
```

must include:

```ts
.select(`
  id,
  internal_prompt,
  group_seat,
  group_wardrobe,
  ai_model,
  output_ratio
`)
```

Adapt to the existing database client.

Map the database value into the generation context.

Example:

```ts
const groupScene: GroupScene = {
  seat: preset.group_seat,

  wardrobe: parseGroupWardrobe(
    preset.group_wardrobe,
  ),
};
```

Then pass it to the existing builder:

```ts
const generation = buildGroupGeneration({
  layout,
  uploadUrls,

  scenePrompt: preset.internal_prompt,

  groupScene,
});
```

## Important

Adding the database column and modifying the prompt builder is insufficient if the intermediate database query does not select the field.

Verify the actual provider request receives wardrobe instructions.

Inspect:

- Normal order creation.
- Immediate generation.
- Background workers.
- Queue processing.
- Retry paths.
- Regeneration paths.
- Admin generation tools.
- Preset preview generation, where applicable.

If the application snapshots preset configuration into orders or jobs at creation time, include the wardrobe configuration in the existing snapshot mechanism.

Preserve the existing retry semantics.

Do not silently change already-created order snapshots unless the architecture explicitly requires it.

Do not create a second competing preset configuration source.

---

# 13. Database Type Generation

If the project uses generated database types:

- Regenerate them through the existing project command when available.
- Include the new nullable JSONB field.
- Ensure Row, Insert and Update types remain consistent.
- Do not expose raw unvalidated JSON directly as a trusted wardrobe configuration.
- Avoid unsafe `as any` conversions.

If generation tooling is unavailable, document the remaining required command.

---

# 14. Admin Integration

Inspect the existing preset administration functionality.

If the project already provides an admin interface for editing family preset configuration, extend it with a wardrobe section.

Do not create a new admin application.

## Recommended admin fields

### Wardrobe mode

Select:

```text
Replace
Adaptive
Preserve
```

Suggested Mongolian labels:

```text
Бүх хувцсыг солих
Тохирохгүй хувцсыг солих
Анхны хувцсыг хадгалах
```

### Dress code

A text field or textarea.

Suggested label:

```text
Хувцаслалтын хэв маяг
```

### Styling direction

A multiline textarea.

Suggested label:

```text
Хувцаслалтын дэлгэрэнгүй заавар
```

### Color palette

Use the existing tag input pattern or a simple editable list.

Suggested label:

```text
Өнгөний зохицол
```

### Excluded garments

Use the existing tag input pattern or a simple editable list.

Suggested label:

```text
Хасах хувцас, хэрэглэл
```

## Admin behavior

- Load existing configurations.
- Preserve configurations during unrelated edits.
- Validate before saving.
- Save normalized JSON.
- Allow configuration to be cleared to NULL deliberately.
- Do not silently reset configuration on unrelated form submissions.
- When mode is preserve, hide or disable irrelevant styling fields without unintentionally deleting stored values.
- Ensure existing authorization checks remain in place.

The wardrobe configuration is an internal generation instruction.

Do not expose it through public preset responses unless explicitly required by existing business logic.

Do not accept arbitrary wardrobe prompt instructions from ordinary customer requests.

---

# 15. Prompt Builder Architecture

Refactor the existing group portrait prompt builder into small, independently testable functions.

Prefer the following organization:

```ts
resolveAttachments()

createPortraitContext()

buildTask()

buildIdentity()

buildLayout()

buildWardrobe()

buildPose()

buildAnatomy()

buildScene()

buildFraming()

buildRealism()

composePrompt()
```

Preserve the current spatial resolver if it already implements the required behavior.

Avoid rewriting working logic unnecessarily.

Maintain:

```ts
import "server-only";
```

where currently required.

Pure helpers may be extracted into testable modules following existing project conventions.

Do not introduce a new AI model call to compose prompts.

Prompt composition must be deterministic.

---

# 16. Portrait Context

Extend the existing portrait context with wardrobe configuration.

Example:

```ts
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

  wardrobe: GroupWardrobe;
}
```

Define one explicit fallback:

```ts
const DEFAULT_WARDROBE: GroupWardrobe = {
  mode: "adaptive",
};
```

Example context creation:

```ts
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

    wardrobe:
      setting.wardrobe ?? DEFAULT_WARDROBE,
  };
}
```

Use validated configuration data.

Do not share mutable wardrobe arrays across generated requests.

Preserve the existing legacy furniture behavior when the entire scene configuration is absent.

Distinguish:

```ts
groupScene: undefined
```

from:

```ts
groupScene: {
  seat: null
}
```

An explicitly null seat must not become an imaginary sofa.

---

# 17. Reference Attachment Integrity

This is a critical invariant.

The attachment list must be finalized before constructing prompt image references.

```ts
const imageUrls = layout.people.map(
  (person) => uploadUrls[person.upload],
);
```

Reference numbers must correspond to actual attachment positions:

```ts
const attached = layout.people.map(
  (person, index) => ({
    ...person,
    imageNumber: index + 1,

    standing:
      person.y < GROUP_BACK_ROW_MAX_Y,
  }),
);
```

Sorting people into visual rows must not change the provider attachment order.

Example:

```text
Attachment order:

Image 1 → Person A
Image 2 → Person B
Image 3 → Person C
Image 4 → Person D
```

Visual arrangement:

```text
Back:
Image 4      Image 2

Front:
Image 3      Image 1
```

This is valid.

Never reorder provider attachments merely to match visual left-to-right order unless all image references are regenerated from the newly finalized list.

Reject missing upload references using the existing error handling pattern.

Preserve valid existing upload behavior.

---

# 18. Generation Task

The prompt must explicitly specify the required person count.

Example:

```text
Create one photorealistic family portrait containing
exactly five people.

Include each reference person exactly once,
with no additional people.

The result should look like a single professional
photograph taken together in the same place
at the same moment.
```

Use grammatically correct solo, pair and group variants where already supported.

Do not use fixed person counts from example prompts.

Do not force every family to consist of grandparents, parents or children.

Do not assume family relationships, ethnicity, age or gender from the preset's example-generation prompt.

The customer's uploaded people are the actual subjects.

---

# 19. Identity Preservation

Implement mode-aware identity instructions.

Suggested implementation:

```ts
function buildIdentity(
  ctx: PortraitContext,
): string {
  const mode = ctx.wardrobe.mode;

  return section(
    "Reference identity",

    sentences(
      ctx.solo
        ? "Use Image 1 as the person's identity reference."
        : "Each reference image represents one distinct person. Match every face exclusively to its own reference image.",

      "Preserve recognizable facial geometry, eye shape and spacing, nose, lips, jawline, apparent age, complexion, natural hair characteristics and distinctive facial features.",

      "Retain individual facial asymmetry, natural skin texture, visible age characteristics, prescription eyewear and recognizable body build where visible.",

      !ctx.solo &&
        "Keep identities distinct without blending, swapping or averaging facial features.",

      mode === "replace" &&
        "The reference images establish personal identity, not wardrobe. Reconstruct the clothing and pose specifically for this new portrait session.",

      mode === "adaptive" &&
        "Reference clothing is secondary to the intended styling of the new portrait.",

      "Use the new scene's camera perspective and lighting rather than reproducing the original photograph's crop, perspective distortion or illumination.",
    ),
  );
}
```

## Requirements

- Preserve identity independently of clothing changes.
- Preserve age characteristics.
- Preserve natural skin texture.
- Preserve individual complexion.
- Preserve visible body build.
- Preserve prescription eyewear.
- Avoid forced beautification.
- Avoid artificial rejuvenation.
- Avoid unnecessary hair changes.
- Avoid mixing references.

Do not include replace-mode identity instructions in preserve mode.

Do not copy source-photo camera distortion into the new portrait.

Do not introduce contradictory instructions concerning hats and visible hair when a reference photo does not reveal the complete hairstyle.

---

# 20. Wardrobe Prompt Builder

Implement a dedicated wardrobe function.

Use the following as the reference behavior.

Adapt helper names to the existing codebase.

```ts
function buildWardrobe(
  ctx: PortraitContext,
): string {
  const {
    mode,
    dressCode,
    direction,
    palette = [],
    exclude = [],
  } = ctx.wardrobe;

  if (mode === "preserve") {
    return section(
      "Wardrobe",

      sentences(
        "Preserve the original clothing, colors and visible garment details from each person's own reference image.",

        "Reconstruct cropped portions naturally with believable fabric texture, fit, folds and lighting.",
      ),
    );
  }

  const instruction =
    mode === "replace"
      ? ctx.solo
        ? "Replace the original reference outfit with a newly selected outfit specifically styled for this portrait session."
        : "Replace the original clothing of every reference person. Dress every individual in a newly selected outfit specifically styled for this portrait session."
      : "Retain reference garments only when they already satisfy the intended dress code, palette, season and level of formality. Replace unsuitable or incomplete outfits.";

  const fallbackDressCode =
    "Polished, age-appropriate clothing deliberately selected for the setting, season and occasion.";

  return section(
    "Wardrobe and styling",

    sentences(
      instruction,

      `Dress code: ${
        dressCode?.trim() || fallbackDressCode
      }`,

      direction?.trim(),

      palette.length > 0 &&
        `Coordinate the wardrobe using a balanced selection of ${palette.join(", ")}.`,

      !ctx.solo &&
        "Give each person an individual outfit while maintaining a cohesive family color palette. Avoid identical matching outfits.",

      "Use realistic garment construction, comfortable sizing, natural fabric texture and believable folds.",

      "Remove incidental bags, backpack straps and unrelated equipment.",

      exclude.length > 0 &&
        `Exclude ${exclude.join(", ")}.`,

      "Preserve facial identity, apparent age, natural body build, prescription eyewear and meaningful personal or cultural features independently of clothing changes.",
    ),
  );
}
```

Ensure:

- No `"undefined"` values appear in prompts.
- No empty palette sentences appear.
- No empty exclusion sentences appear.
- No duplicate contradictory clothing instructions appear.
- Every replace-mode configuration clearly requires new clothing.
- Palette selection does not require using every configured color.
- Each outfit remains individually styled.
- The prompt is natural English rather than serialized JSON.

Avoid injecting raw JSON into the provider prompt.

---

# 21. Spatial Layout Instructions

Preserve the existing design where posture is derived exclusively from layout coordinates.

```ts
standing:
  person.y < GROUP_BACK_ROW_MAX_Y
```

Do not derive standing or seated status from wardrobe, age, gender, prompt examples or model assumptions.

## 21.1. Row ordering

Sort each visual row by the horizontal coordinate.

Keep left and right directions from the viewer's perspective.

## 21.2. Mixed-row arrangement

Use the following physical guidance:

```text
Arrange the standing subjects naturally behind
the seated subjects with enough physical space
for upright posture and realistic body depth.

The back row occupies a slightly deeper plane
than the seated row while remaining close enough
to form one connected family group.
```

## 21.3. Seating surface

Use:

```text
Seat the front-row subjects on the same seating
surface with natural differences in torso height
and body proportions.
```

Do not force all seated heads to the same height.

Do not force every standing head to the same height.

## 21.4. Direct alignment

Prefer:

```text
Image 3 stands naturally behind Image 1,
with an unobstructed face.
```

Avoid unnecessarily forcing exact vertical head alignment:

```text
Image 3's face must be directly above Image 1's head.
```

The latter may encourage unnatural neck placement or torso compression.

## 21.5. Between two subjects

Prefer:

```text
Image 3 stands behind the gap between
Image 1 and Image 2.
```

The person's height must be determined by natural anatomy rather than forcing the head into a small predefined gap.

## 21.6. Offset placement

Support:

```text
Image 3 stands behind and to the left of Image 1.

Image 4 stands behind and to the right of Image 1.
```

## 21.7. Asymmetry

Preserve intentional asymmetry.

Do not redistribute people solely to make the arrangement symmetrical.

Do not invent empty mirror positions that do not exist in the layout.

## 21.8. Special cases

Support:

- All seated.
- All standing.
- Mixed seated and standing.
- A single seated anchor with multiple standing subjects.
- One standing subject between two seated subjects.
- Multiple standing subjects sharing a wide gap.
- Asymmetric arrangements.
- Explicitly unnamed furniture.
- Legacy scene configuration.

When everyone is standing, do not reference imaginary seated people.

---

# 22. Pose and Expression

Implement a dedicated pose section.

Suggested implementation:

```ts
function buildPose(
  ctx: PortraitContext,
): string {
  return section(
    "Pose and expression",

    sentences(
      ctx.solo
        ? "Use a relaxed professional portrait pose with the subject looking toward the camera."
        : "Pose the family as a professional portrait photographer would, with everyone looking toward the camera.",

      "Use comfortable posture, relaxed shoulders, natural head positions and subtle individual variations in body angle.",

      "Keep expressions warm and authentic, with relaxed eyes and gentle natural smiles.",

      ctx.seated.length > 0 &&
        "Seated subjects sit comfortably upright with their weight supported by the seating surface, natural shoulder alignment and hands resting comfortably on their laps or beside them.",

      ctx.standing.length > 0 &&
        "Standing subjects remain upright with their weight naturally supported through their legs, shoulders relaxed and heads balanced naturally above their necks.",

      ctx.mixedRows &&
        "Keep standing subjects upright rather than bending forward over the seated subjects or lowering their heads to match the front row.",

      !ctx.solo &&
        "Allow subtle inward body angles and natural shoulder overlap while keeping every face clearly visible.",

      !ctx.solo &&
        "Allow gentle physical contact only where anatomically comfortable, with believable arm length and natural hand placement.",
    ),
  );
}
```

Do not unnecessarily require:

- Hands placed on other people's shoulders.
- Everyone holding hands.
- Identical smiles.
- Identical posture.
- Identical shoulder angles.
- Standing subjects bending forward.
- Every hand to be visible despite natural occlusion.

Natural physical contact is optional.

---

# 23. Anatomical Proportions

Create a dedicated anatomy function independent from photographic lighting.

Suggested implementation:

```ts
function buildAnatomy(
  ctx: PortraitContext,
): string {
  return section(
    "Anatomy and physical proportions",

    sentences(
      "Construct each person as a physically coherent human body with natural anatomical proportions.",

      "Maintain a realistic relationship between head size, neck length, shoulder width, torso length and arm length.",

      "Keep each head naturally supported by the neck and aligned with the person's own spine and shoulders.",

      "Preserve individual body builds without artificially slimming, widening, stretching or compressing the torso.",

      !ctx.solo &&
        "Respect natural differences in height, build, age and head size across the group.",

      "Maintain age-appropriate proportions, including the natural body scale of children when present.",

      ctx.mixedRows &&
        "Standing subjects retain their natural upright torso length even where their lower bodies are hidden behind the seated row or furniture.",

      ctx.mixedRows &&
        "The seated people and furniture naturally occlude portions of the standing bodies without shortening or disconnecting their anatomy.",

      ctx.standing.length > 1 &&
        "Allow the standing subjects' head heights and shoulder lines to vary naturally rather than aligning them artificially.",

      "Maintain anatomically connected shoulders, elbows, wrists and hands, including partially occluded limbs.",
    ),
  );
}
```

## Physical requirements

The portrait must maintain:

- Coherent head-to-neck relationships.
- Natural neck length.
- Appropriate shoulder width.
- Realistic torso length.
- Natural hand scale.
- Anatomically connected limbs.
- Realistic seated weight distribution.
- Natural standing posture.
- Plausible depth between rows.
- Correct physical occlusion.
- Natural differences in height.

Do not implement arbitrary fixed anatomical percentages.

Do not instruct the provider to make every standing head exactly a fixed percentage smaller.

Do not apply identical adult body ratios to children.

Do not infer exact real-world height from reference images when scale information is unavailable.

---

# 24. Scene Prompt Handling

The existing `internal_prompt` is the source of truth for:

- Environment.
- Location.
- Interior design.
- Camera perspective.
- Lens aesthetic.
- Furniture appearance.
- Lighting.
- Background.
- Environmental color palette.
- Photographic mood.

Keep the existing family preset scene prompts unchanged during this implementation.

Do not use `example_output_prompt` as the customer generation scene.

Do not parse the first sentence using a generic regular expression.

Do not split scene text based on arbitrary punctuation.

Do not introduce a universal 70mm or 85mm lens instruction that conflicts with configured preset perspectives.

The existing presets intentionally use different perspectives.

Examples:

```text
fam-002 → 50mm
fam-005 → 65mm
fam-010 → 40mm
fam-013 → 70mm
fam-014 → 85mm
fam-016 → 60mm
```

Preserve this differentiation.

Suggested implementation:

```ts
function buildScene(
  ctx: PortraitContext,
): string {
  if (ctx.scenePrompt.trim()) {
    return section(
      "Camera, environment and lighting",

      ctx.scenePrompt.trim(),
    );
  }

  return section(
    "Camera, environment and lighting",

    sentences(
      "Use a level camera and a natural portrait perspective.",

      "Use soft directional illumination, realistic colors and an understated background.",
    ),
  );
}
```

If existing scene wording clearly contradicts wardrobe requirements, report the conflict rather than silently rewriting unrelated database content.

---

# 25. Camera Geometry and Framing

The previous system may encourage overly tight group framing.

The new system must favor natural human proportions over filling every part of the canvas.

Implement the following principles:

- Choose sufficient camera distance.
- Allow comfortable headroom.
- Keep outer shoulders comfortably within the composition.
- Preserve natural differences in standing height.
- Include seated laps where appropriate.
- Avoid abrupt crops through resting hands.
- Preserve the configured output aspect ratio.
- Do not force every body to fit by compression.
- Keep the composition suitable for printing.

Suggested implementation:

```ts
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

  let crop: string;

  if (mixedRows) {
    crop = [
      "Use a moderately wide, balanced family portrait composition.",
      "Include the seated subjects' laps and naturally visible resting hands,",
      "with comfortable headroom above the tallest standing subject.",
    ].join(" ");
  } else if (seated.length > 0) {
    crop = solo
      ? "Include the seated subject's lap, naturally visible hands and comfortable headroom."
      : "Include the seated subjects' laps and naturally visible hands with comfortable headroom.";
  } else if (standing.length > 0 && seat) {
    crop = [
      `Include the upper portion of the ${seat} in the foreground`,
      "while preserving natural standing proportions and comfortable headroom.",
    ].join(" ");
  } else {
    crop = solo
      ? "Use a balanced three-quarter portrait with comfortable headroom."
      : "Use a balanced three-quarter group portrait with comfortable headroom.";
  }

  return section(
    "Camera framing",

    sentences(
      crop,

      "Leave sufficient breathing room above the heads and around the outer shoulders.",

      "Keep the subjects prominent without filling the frame edge to edge.",

      "Choose a camera distance that comfortably accommodates the entire arrangement.",

      "If more space is needed, move the camera farther back rather than compressing bodies, enlarging heads or forcing unnatural poses.",

      "Avoid awkward crops through visible hands, wrists, elbows or other major joints.",
    ),
  );
}
```

Do not require full-body framing for a seated and standing family portrait.

Do not require the provider to expose limbs that should naturally be hidden behind furniture.

The current family presets use landscape 4:3 output.

Preserve the existing provider-level ratio configuration.

Do not hardcode 4:3 into a shared builder that may also serve other output ratios unless it is explicitly passed as a validated parameter.

---

# 26. Photographic Realism

Keep photography-specific physical integration in its own function.

```ts
function buildRealism(
  ctx: PortraitContext,
): string {
  return section(
    "Photographic realism",

    sentences(
      "Render the portrait as a single authentic camera photograph with physically consistent perspective, scale, depth and illumination.",

      ctx.mixedRows &&
        "Apply the subtle perspective difference expected between the nearer seated row and the slightly more distant standing row.",

      "Keep all faces and eyes clearly focused with sufficient depth of field.",

      "Preserve natural pores, fine wrinkles, skin texture and realistic tonal variation.",

      !ctx.solo &&
        "Preserve individual complexions and skin tones under the same shared lighting.",

      "Match light direction, softness, exposure and color temperature across faces, clothing, hair and furniture.",

      "Include natural contact shadows, subtle ambient occlusion and believable light falloff.",

      ctx.seated.length > 0 &&
        "Show realistic interaction between seated bodies, clothing and the supporting furniture.",

      "Maintain realistic fabric texture and clean subject edges without artificial cutout outlines.",

      "Use restrained professional retouching without plastic skin, excessive smoothing or an artificial composite appearance.",

      "Deliver a clean finished photograph without added captions, watermarks, borders or collage elements.",
    ),
  );
}
```

Do not use unnecessary generic quality keywords such as:

```text
masterpiece
best quality
insane details
32K
ultra hyper mega realistic
```

Prefer physically meaningful photographic instructions.

---

# 27. Final Prompt Composition

Use this logical order:

```ts
function composePrompt(
  ctx: PortraitContext,
): string {
  return paragraphs(
    buildTask(ctx),

    buildIdentity(ctx),

    buildLayout(ctx),

    buildWardrobe(ctx),

    buildPose(ctx),

    buildAnatomy(ctx),

    buildScene(ctx),

    buildFraming(ctx),

    buildRealism(ctx),
  );
}
```

The provider should receive a single coherent English-language prompt.

Logical sections:

```text
01. Generation task
02. Reference identity
03. Subject placement
04. Wardrobe and styling
05. Pose and expression
06. Anatomy and physical proportions
07. Camera, environment and lighting
08. Camera framing
09. Photographic realism
```

Use readable section headings and natural sentences.

Avoid excessive repetition.

Do not duplicate the same negative instruction in multiple sections.

Do not append deprecated wardrobe paragraphs after the new wardrobe function.

Do not allow scene instructions and global instructions to contradict each other.

---

# 28. Prompt Efficiency

The new builder must improve instruction clarity without unnecessarily inflating prompt size.

The code examples in this document define intended behavior.

They may be compacted where equivalent semantics are preserved.

Do not blindly concatenate every historical instruction from previous implementations.

Measure generated prompt length for representative presets:

- fam-001
- fam-005
- fam-006
- fam-013
- fam-016
- fam-018

Report:

- Character count.
- Word count.
- Provider-specific token count if an approved tokenizer already exists.

Investigate the actual provider prompt length limits if documented in the repository.

Do not introduce an arbitrary prompt truncation mechanism.

Never truncate critical identity, layout or wardrobe instructions silently.

Prioritize:

1. Identity and count.
2. Placement.
3. Wardrobe mode and dress code.
4. Anatomy and framing.
5. Scene and lighting.
6. Secondary descriptive detail.

Avoid repeating generic fabric and photography instructions unnecessarily.

---

# 29. Example Output Prompt Isolation

This is a critical distinction.

The database contains two different prompt types.

## internal_prompt

Used for customer generation.

Provides:

- Scene.
- Camera.
- Lighting.
- Environment.

## example_output_prompt

Used for generating example images for the product catalog.

May contain:

- Fixed family member counts.
- Grandparents.
- Children.
- Example-specific ages.
- Example-specific gender assignments.
- Fictional identities.
- Entirely original generated individuals.
- Precise demonstration layouts.

Do not inject `example_output_prompt` into production customer portrait generation.

In particular, the following must never leak from example prompts into customer generation:

```text
Generate entirely original, realistic individuals.

The family consists of one elderly grandfather,
one elderly grandmother...

A 70-year-old Mongolian grandfather...

A 12-year-old grandson...
```

The wardrobe styling in this specification is inspired by the intended example aesthetic, not by fixed family identities.

Do not modify existing example-generation prompts as part of this task.

---

# 30. Regression Case: Pure White Studio

The primary regression target is:

```text
Preset ID: fam-013
Name: Pure White Studio
Category: cat-family
Seat: white upholstered bench
Ratio: 4:3
```

The previous generation produced a five-person family portrait where:

- A standing subject retained a baseball cap.
- The same subject retained an outdoor jacket.
- The same subject retained backpack straps.
- Another standing subject retained a casual white T-shirt.
- A seated subject retained a blue T-shirt with printed branding.
- Several standing body proportions appeared compressed.
- The center standing subject appeared to lean forward unnaturally.
- The overall framing was too tight.

The new implementation must address these failures.

## 30.1. Expected prompt behavior

The generated prompt must clearly communicate:

```text
The reference images establish personal identity,
not wardrobe.

Replace the original clothing of every reference person.

Dress every individual in a newly selected outfit
specifically styled for this portrait session.

Dress code: Refined semi-formal clothing for a
professionally styled white studio family portrait.
```

The generated prompt must include the configured studio palette and exclusions.

It must contain no conditional clothing retention language.

## 30.2. Expected visual wardrobe direction

For a representative adult group, acceptable outcomes include:

- Navy blazer with an ivory collared shirt.
- Pale blue Oxford shirt.
- Elegant taupe blouse.
- Ivory blouse with a fine cardigan.
- Deep navy button-up shirt.
- Soft charcoal tailored trousers.

These are examples, not fixed assignments to particular image numbers.

Do not hardcode wardrobe choices based on position or reference image number.

Do not force a person into a specific gendered garment based solely on their assigned position.

## 30.3. Expected anatomical direction

The generated portrait should aim for:

- Upright standing subjects.
- Natural neck lengths.
- Plausible shoulder widths.
- Natural height differences.
- Realistic torso lengths.
- Correct foreground and background occlusion.
- Comfortable headroom.
- Natural arm length.
- No compressed standing bodies.
- No duplicated limbs.
- No unnecessary forward bending.

## 30.4. Important furniture requirement

The actual configured furniture for fam-013 is:

```text
white upholstered bench
```

Do not replace it with:

```text
ivory sofa
```

or:

```text
living room sofa
```

The preset's existing physical furniture must remain consistent.

---

# 31. Unit Test Requirements

Use the repository's existing test framework.

Add focused tests that verify prompt semantics, not only full-string snapshots.

Snapshots may be used as supplementary regression fixtures.

## 31.1. Attachment tests

| Test | Expected |
|---|---|
| Normal upload order | Correct image numbering |
| Shuffled upload references | Correct provider attachment mapping |
| Visually reordered people | Image numbering unchanged |
| Missing upload | Existing validation error |
| Invalid upload index | Validation error |
| Empty layout | Validation error |
| Duplicate person ID | Validation error if already prohibited |
| Invalid coordinates | Validation error |

## 31.2. Layout tests

| Test | Expected |
|---|---|
| One seated person | Natural solo seated layout |
| One standing person | Natural solo standing layout |
| Two seated | Correct left-to-right placement |
| Two standing | No imaginary seated row |
| One seated and one standing | Direct or offset relationship |
| Two seated and one standing between | Correct between relationship |
| Two seated and one standing left | Asymmetric layout preserved |
| One seated and two standing | Separate standing offsets |
| Two seated and two standing | Correct column relationships |
| Two seated and three standing | Correct mixed-row arrangement |
| Three seated and two standing | Correct relative placements |
| Five seated | Correct visual order |
| All standing with seat null | No invented furniture |
| All seated with seat null | No invented sofa |
| Legacy missing scene | Existing legacy behavior |
| Duplicate standing anchors | No impossible identical direct placement |

## 31.3. Wardrobe tests

Test all three wardrobe modes independently.

### Replace

Assert:

- Explicit clothing replacement instruction.
- Dress code included.
- Styling direction included.
- Palette included.
- Exclusions included.
- No adaptive retention instruction.
- No preserve-mode garment instruction.
- Identity preservation remains present.

### Adaptive

Assert:

- Suitable reference garments may be retained.
- Unsuitable garments are replaced.
- Dress code takes precedence.
- Missing clothing is reconstructed appropriately.

### Preserve

Assert:

- Original garments are explicitly preserved.
- No replacement instruction appears.
- No unrelated generic wardrobe reset is appended.
- No configured replacement exclusions contradict preservation.

### Missing configuration

Assert:

- No runtime exception.
- Adaptive fallback is used.
- Existing legacy furniture behavior remains valid.

### Invalid configuration

Assert:

- Runtime validation rejects or safely handles malformed JSON.
- Raw malformed values are never interpolated.
- Undefined and null values do not become literal prompt fragments.

## 31.4. Anatomy tests

Mixed-row prompts must contain semantic instructions concerning:

- Upright posture.
- Realistic body depth.
- Natural torso length.
- Occlusion rather than compression.
- Natural variation in standing head height.
- Camera distance.
- Comfortable headroom.

All-seated prompts must not contain references to nonexistent standing subjects.

All-standing prompts must not contain references to nonexistent seated subjects.

## 31.5. Scene tests

Assert:

- Existing internal prompt is included.
- The scene is not duplicated.
- No forced conflicting lens instruction appears.
- Explicit furniture remains consistent.
- Example-generation instructions are absent.
- Empty scene fallback works.

## 31.6. Prompt formatting tests

Assert no generated prompt contains accidental output such as:

```text
undefined
[object Object]
null
,, 
Exclude .
Image 0
```

Avoid fragile tests that depend on exact punctuation unless testing formatting itself.

---

# 32. Preset-Specific Integration Tests

Test representative configurations from each style family.

| Preset | Expected wardrobe property |
|---|---|
| fam-001 | Smart casual |
| fam-002 | Scandinavian natural fabrics |
| fam-004 | Luxury formal |
| fam-005 | Summer linen |
| fam-006 | Authentic Mongolian deel |
| fam-007 | Outdoor jackets allowed |
| fam-009 | Desert-tone Mongolian deel |
| fam-010 | Traditional Mongolian construction |
| fam-011 | Light traditional styling |
| fam-012 | Premium silk Mongolian deel |
| fam-013 | Semi-formal replacement |
| fam-014 | Classic dark formal |
| fam-015 | Warm neutral studio tailoring |
| fam-016 | Contemporary pastel editorial |
| fam-017 | Autumn coats allowed |
| fam-018 | Insulated winter clothing required |
| fam-019 | Spring attire |
| fam-020 | Festive indoor wardrobe |
| fam-021 | Heritage tailoring |

Critical negative regression tests:

- fam-007 must not globally prohibit outdoor jackets.
- fam-017 must not globally prohibit autumn coats.
- fam-018 must not globally prohibit winter coats.
- fam-006 must not default to Western formal clothing.
- fam-013 must not retain casual sports garments.
- fam-014 must not inherit the white studio palette.
- fam-016 must not inherit the Mongolian traditional wardrobe.
- fam-020 must not automatically introduce Santa costumes.

This is why exclusions must be preset-specific rather than a universal hardcoded list.

---

# 33. Database Verification

After applying migrations in an authorized development environment, verify all target records.

Adapt table names where necessary.

## 33.1. Verify configurations

```sql
SELECT
  id,
  name_en,
  is_active,
  group_seat,
  group_wardrobe->>'mode' AS wardrobe_mode,
  group_wardrobe->>'dressCode' AS dress_code
FROM public.presets
WHERE category_id = 'cat-family'
  AND id ~ '^fam-(00[1-9]|01[0-9]|02[01])$'
ORDER BY id;
```

Expected for a database containing all supplied presets:

```text
21 records
21 valid wardrobe configurations
21 replace-mode configurations
```

## 33.2. Verify no missing configurations

```sql
SELECT
  id,
  name_en
FROM public.presets
WHERE category_id = 'cat-family'
  AND id ~ '^fam-(00[1-9]|01[0-9]|02[01])$'
  AND group_wardrobe IS NULL;
```

Expected:

```text
0 rows
```

## 33.3. Verify configuration counts

```sql
SELECT
  group_wardrobe->>'mode' AS mode,
  COUNT(*) AS total
FROM public.presets
WHERE category_id = 'cat-family'
  AND id ~ '^fam-(00[1-9]|01[0-9]|02[01])$'
GROUP BY group_wardrobe->>'mode';
```

Expected:

```text
replace | 21
```

## 33.4. Verify white studio configuration

```sql
SELECT
  id,
  group_seat,
  jsonb_pretty(group_wardrobe)
FROM public.presets
WHERE id = 'fam-013'
  AND category_id = 'cat-family';
```

Verify:

```text
mode = replace
dressCode contains semi-formal
group_seat = white upholstered bench
```

## 33.5. Verify unrelated data preservation

Compare the relevant records before and after the migration.

Confirm:

- Prices unchanged.
- Active states unchanged.
- Existing internal prompts unchanged.
- Existing example prompts unchanged.
- Existing furniture unchanged.
- Existing model configuration unchanged.
- Other categories unchanged.
- Existing rows not deleted or duplicated.

If the development database does not contain all 21 presets, report the missing IDs.

Do not silently fabricate missing production records.

---

# 34. End-to-End Prompt Inspection

Implement or reuse a development-only prompt preview mechanism that does not call the image provider.

Generate deterministic prompt fixtures for at least:

```text
fam-001
fam-005
fam-006
fam-013
fam-016
fam-018
```

Use synthetic test attachment URLs or mock references.

Example test layout:

```ts
const layout = {
  people: [
    {
      id: "person-a",
      upload: 0,
      x: 0.32,
      y: 0.75,
    },
    {
      id: "person-b",
      upload: 1,
      x: 0.68,
      y: 0.75,
    },
    {
      id: "person-c",
      upload: 2,
      x: 0.25,
      y: 0.25,
    },
    {
      id: "person-d",
      upload: 3,
      x: 0.50,
      y: 0.25,
    },
    {
      id: "person-e",
      upload: 4,
      x: 0.75,
      y: 0.25,
    },
  ],
};
```

Adapt the object to the actual `GroupLayout` schema and row threshold.

Expected visual arrangement:

```text
      Image 3       Image 4       Image 5

             Image 1       Image 2
```

Verify:

- Attachment numbering.
- Seated versus standing interpretation.
- Relative horizontal arrangement.
- Wardrobe configuration reaches the final prompt.
- Correct furniture.
- Presence of mixed-row anatomy instructions.
- No example-generation identities.
- No duplicated scene instructions.

Do not expose prompt preview functionality to unauthorized users.

Do not use signed customer URLs inside test fixtures.

---

# 35. Optional Visual Evaluation Protocol

This section describes manual testing after authorization.

Do not initiate paid requests automatically.

Automated prompt tests validate instructions, not actual model compliance.

Visual quality must be evaluated separately.

## 35.1. White studio comparison

Use the same authorized reference images and layout across variants.

| Variant | Configuration |
|---|---|
| A | Existing production prompt |
| B | New wardrobe only |
| C | New wardrobe + anatomy |
| D | New wardrobe + anatomy + framing |
| E | Complete V2 builder |

Keep constant where supported:

- Model.
- Reference images.
- Reference order.
- Layout.
- Aspect ratio.
- Resolution.
- Provider quality settings.
- Seed.

If deterministic seeds are unavailable, compare multiple samples within the approved budget.

## 35.2. Evaluation rubric

Score each output manually.

| Metric | Maximum |
|---|---:|
| Identity preservation | 10 |
| Correct person count | 10 |
| Correct reference mapping | 10 |
| Seated/standing accuracy | 10 |
| Horizontal layout accuracy | 10 |
| Wardrobe compliance | 10 |
| Natural anatomical proportions | 10 |
| Hands and arm integrity | 10 |
| Photographic integration | 10 |
| Framing and overall presentation | 10 |

Total:

```text
100 points
```

Do not accept a high total score as compensation for severe identity errors, missing people or duplicated subjects.

Track critical failures separately.

## 35.3. Clothing compliance

For fam-013, evaluate:

- Did each person receive a newly styled outfit?
- Were baseball caps removed?
- Were backpacks removed?
- Were visible straps removed?
- Were outdoor jackets replaced?
- Were casual T-shirts replaced?
- Were unintended logos removed?
- Does the family appear semi-formally dressed?
- Are colors coordinated but not identical?

## 35.4. Physical realism

Evaluate:

- Are standing subjects upright?
- Are torsos naturally proportioned?
- Are necks and shoulders connected?
- Are apparent heights naturally varied?
- Do partially hidden bodies remain believable?
- Do seated subjects interact naturally with furniture?
- Is headroom sufficient?
- Are hands naturally connected and positioned?
- Is there realistic depth between rows?

Document any recurring visual failures.

Do not claim the issue is solved solely because prompt text changed.

---

# 36. Security and Privacy

Maintain existing authorization and data protection requirements.

Do not:

- Log signed upload URLs.
- Commit real customer photographs.
- Store customer reference images in test fixtures.
- Expose internal generation prompts to public clients.
- Expose internal wardrobe configuration unnecessarily.
- Allow arbitrary customer-provided strings to override internal wardrobe policy.
- Send images to additional third-party services.
- Store raw production credentials.
- Disable row-level security.
- Bypass admin authorization.
- Introduce customer identity classification.

Use existing server-side preset retrieval patterns.

The database wardrobe configuration is trusted administrative configuration only after validation.

---

# 37. Error Handling

The new system must not cause existing orders to fail simply because a legacy wardrobe configuration is absent.

## Missing configuration

```text
Use adaptive fallback.
```

## Explicitly null furniture

```text
Do not name furniture.
```

## Missing entire legacy scene configuration

```text
Use the existing legacy behavior.
```

## Invalid wardrobe configuration

```text
Reject invalid admin writes.
Safely handle invalid stored values.
Report a sanitized warning.
Do not interpolate malformed JSON.
```

## Missing upload

```text
Preserve existing user-facing error behavior.
```

## Missing preset data

```text
Follow existing application error handling.
Do not invent a new production preset.
```

---

# 38. Deployment Strategy

Implement the change as an additive, backward-compatible migration.

Recommended rollout order:

1. Add nullable database column.
2. Ensure database constraint is valid.
3. Populate the 21 preset configurations.
4. Update generated database types.
5. Deploy application support for wardrobe configuration.
6. Update admin functionality where applicable.
7. Run automated verification.
8. Perform authorized visual evaluation.
9. Monitor generation quality.

Older application versions should continue functioning while ignoring the new column.

Do not deploy code that requires the new column before the schema migration is available.

Do not introduce destructive schema changes.

---

# 39. Rollback Strategy

Provide documented rollback instructions consistent with project conventions.

The preferred application rollback is to deploy the previous prompt builder while retaining the additive JSONB column.

Do not automatically drop the database column during application rollback.

Dropping the column would destroy wardrobe configurations and later administrator edits.

If a schema rollback is required:

1. Export the wardrobe configurations.
2. Confirm the rollback is authorized.
3. Ensure application code no longer depends on the column.
4. Remove constraints using established migrations.
5. Remove the column only when explicitly authorized.

Do not perform destructive rollback operations automatically.

---

# 40. Performance Requirements

The new implementation must remain lightweight.

Requirements:

- No additional image generation calls.
- No extra LLM calls.
- No per-person database queries.
- No unnecessary database round trips.
- No additional image download solely for wardrobe selection.
- No new vision classification pipeline.
- No face analysis service.
- No expensive prompt preprocessing.
- No remote configuration lookup during prompt composition.
- No database index on group_wardrobe unless a demonstrated query requires it.

Wardrobe configuration should be retrieved alongside existing preset data.

Prompt generation should be a synchronous deterministic operation after data retrieval.

---

# 41. Implementation Checklist

## Database

- [ ] Identify the actual preset table.
- [ ] Add nullable group_wardrobe JSONB column.
- [ ] Add database validation constraint.
- [ ] Add database column documentation.
- [ ] Create complete 21-preset data migration.
- [ ] Update seed sources where applicable.
- [ ] Include inactive presets.
- [ ] Preserve existing business data.
- [ ] Verify migration in an authorized development database.

## Types and validation

- [ ] Add WardrobeMode.
- [ ] Add GroupWardrobe.
- [ ] Extend GroupScene.
- [ ] Update generated database types.
- [ ] Implement runtime configuration validation.
- [ ] Implement adaptive fallback.
- [ ] Support explicit null configuration safely.

## Generation pipeline

- [ ] Update preset queries.
- [ ] Update preset-to-GroupScene mapping.
- [ ] Update background workers.
- [ ] Update retries and regeneration paths.
- [ ] Update existing snapshots where appropriate.
- [ ] Preserve attachment ordering.
- [ ] Preserve provider payload structure.

## Prompt builder

- [ ] Separate identity and wardrobe instructions.
- [ ] Implement replace mode.
- [ ] Implement adaptive mode.
- [ ] Implement preserve mode.
- [ ] Add preset-specific styling direction.
- [ ] Add palette handling.
- [ ] Add exclusion handling.
- [ ] Remove legacy contradictory wardrobe instructions.
- [ ] Improve standing posture.
- [ ] Improve anatomical instructions.
- [ ] Improve physical occlusion.
- [ ] Improve camera framing.
- [ ] Preserve existing scene camera perspectives.
- [ ] Preserve named furniture.
- [ ] Avoid unnecessary prompt duplication.

## Admin

- [ ] Locate existing preset editor.
- [ ] Add mode selection where applicable.
- [ ] Add dress code input.
- [ ] Add direction input.
- [ ] Add palette editing.
- [ ] Add exclusion editing.
- [ ] Validate before saving.
- [ ] Preserve configuration during unrelated edits.
- [ ] Maintain existing authorization.

## Testing

- [ ] Attachment integrity tests.
- [ ] Layout tests.
- [ ] Wardrobe mode tests.
- [ ] Anatomy tests.
- [ ] Framing tests.
- [ ] Preset-specific regression tests.
- [ ] Migration verification.
- [ ] Prompt previews without paid requests.
- [ ] Type checking.
- [ ] Linting.
- [ ] Existing test suite.

---

# 42. Definition of Done

The implementation is complete only when:

1. The database supports structured wardrobe configurations.
2. All 21 supplied presets have their intended configurations in the migration and applicable seed source.
3. The application retrieves and validates the configuration.
4. The configuration reaches every relevant generation path.
5. Replace mode explicitly requires clothing replacement for every person.
6. Adaptive mode remains backward compatible.
7. Preserve mode does not contain contradictory replacement instructions.
8. White studio generation uses semi-formal styling.
9. Traditional presets use authentic Mongolian deel styling.
10. Winter and autumn presets retain appropriate seasonal outerwear.
11. Standing subjects receive natural anatomical and posture instructions.
12. Camera framing favors body proportions over forced tight composition.
13. Attachment order remains correct.
14. Existing furniture remains consistent.
15. Existing model and price configuration remains unchanged.
16. Example-generation instructions do not leak into customer generation.
17. No unrelated categories are modified.
18. Appropriate automated tests have been added.
19. Available verification commands have been executed.
20. Unverified visual quality and production rollout steps are clearly documented.

---

# 43. Required Final Agent Report

After implementation, provide a concise report containing:

## 43.1. Summary

Explain:

- What was implemented.
- Which architectural decisions were made.
- How the system now handles wardrobe replacement.
- How anatomy and framing were improved.

## 43.2. Files changed

List every created or modified file and its purpose.

## 43.3. Database changes

Include:

- Migration filename.
- Actual table name.
- Column definition.
- Constraint details.
- Number of wardrobe configurations included.
- Whether the migration was locally executed.
- Whether any target IDs were missing.
- Remaining deployment commands.

## 43.4. Generation pipeline verification

Identify the actual path:

```text
Database preset
    ↓
Server-side preset retrieval
    ↓
Validated wardrobe configuration
    ↓
GroupScene
    ↓
buildGroupGeneration
    ↓
composePrompt
    ↓
Provider request
```

Confirm each relevant call site.

## 43.5. Tests

Provide:

- Commands executed.
- Successful tests.
- Failed tests.
- Type-check results.
- Lint results.
- Any unavailable tooling.

Do not claim tests passed if they were not executed.

## 43.6. Prompt previews

Include a representative generated prompt or relevant sections for:

```text
fam-013 — Pure White Studio
fam-006 — Endless Mongolian Steppe
fam-018 — Winter Wonderland
```

Demonstrate that each has distinct wardrobe instructions.

## 43.7. Remaining risks

Document:

- Any unverified provider behavior.
- Any migration steps requiring authorization.
- Any missing database access.
- Any untested visual quality.
- Any existing application limitations not addressed by this task.

Do not claim guaranteed facial identity preservation or guaranteed wardrobe compliance.

Prompt improvements must be verified through authorized image generation experiments.

---

# 44. Final Engineering Principle

The reference photograph determines who the person is.

The layout determines where the person belongs.

The preset determines the environment.

The wardrobe configuration determines how the person is dressed.

The prompt builder determines how all subjects are physically and photographically integrated into one believable portrait.

Preserve the person.

Reconstruct the portrait.

Do not reconstruct the reference photograph.
````

---

## AI agent-д өгөх execution prompt

Дээрх MD файлыг project root эсвэл `docs/` дотор хадгалсны дараа agent-д дараах prompt-ийг өг.

```text
Read FAMILY_PORTRAIT_ENGINE_V2.md completely and implement
the specification in this repository.

Treat the document as the implementation requirements,
not merely as a suggestion.

First inspect the actual repository architecture, database
migration conventions, group-layout implementation, preset
queries, order generation pipeline, background workers,
admin preset editor and existing test framework.

Then implement the changes end-to-end.

Important requirements:

1. Create an additive database migration for group_wardrobe.
2. Include all 21 complete preset wardrobe configurations.
3. Update the existing TypeScript types and runtime validation.
4. Ensure group_wardrobe reaches the actual image generation
   provider prompt through every relevant generation path.
5. Refactor the existing prompt builder without breaking
   attachment numbering or group placement.
6. Implement explicit wardrobe replacement and improved
   anatomical proportions, posture, occlusion and framing.
7. Preserve existing internal_prompt, example_output_prompt,
   group_seat, model, pricing and active preset states.
8. Add automated regression tests.
9. Run available type checking, linting and tests.
10. Produce a final implementation report with actual results.

Do not hardcode family preset IDs in the runtime prompt builder.
The database must be the runtime source of truth.

Do not stop after generating a plan.
Implement the required changes.

Do not apply migrations to production or trigger paid image
generation requests without explicit authorization.

If actual repository details differ from the document,
adapt the implementation to the existing architecture while
preserving the specified behavior.

Do not make unrelated changes.