# TASK: Family Portrait Generation — Prompt Builder v5 and Preset Refactor

## Objective

Implement a production-ready refactor of the family portrait image
generation system.

Upgrade the existing group layout prompt builder to v5 and refactor
all 21 family presets (fam-001 through fam-021) to follow the new
prompt architecture.

The primary goals are:

1. Improve facial identity preservation.
2. Reduce oversized-head and undersized-body generation issues.
3. Preserve exact reference-image-to-person mapping.
4. Preserve user-selected seating and standing arrangements.
5. Reduce redundant and conflicting prompt instructions.
6. Improve photographic realism and consistency.
7. Improve wardrobe replacement accuracy.
8. Maintain clear separation between preset-specific instructions
   and shared portrait-generation instructions.
9. Keep existing production behavior backward-compatible wherever
   possible.
10. Make future preset creation and maintenance easier.

This is an implementation task, not a planning-only task.

Inspect the repository, understand the existing implementation,
make the necessary code changes, add tests, and verify the result.

Do not stop after providing recommendations.

---

# 1. SOURCE MATERIAL

Use the following supplied resources as the intended implementation
and content baseline:

- Existing group-layout-prompt-v4.ts
- Supplied group-layout-prompt-v5.ts implementation
- Supplied generate-family-presets-v5.mjs generator
- Existing 21 family preset records
- Existing group-layout and group-wardrobe types
- Existing project documentation and migration conventions

If the supplied files already exist in the repository, inspect them
before editing.

If the supplied v5 implementation or preset definitions are missing,
do not silently invent replacements for unavailable data. Identify
the missing source and report what is required.

Treat the supplied v5 implementation as a design baseline, not as
a reason to overwrite repository-specific architecture blindly.

Adapt integration details to the actual repository.

---

# 2. INSPECT THE EXISTING SYSTEM FIRST

Before modifying code, locate and understand:

- group-layout-prompt.ts
- group-layout-prompt-v2.ts
- group-layout-prompt-v3.ts
- group-layout-prompt-v4.ts
- group-layout-prompt-v5.ts, if present
- group-layout.ts
- group-wardrobe.ts
- GroupLayout
- GroupPerson
- GroupScene
- GroupWardrobe
- DEFAULT_WARDROBE
- GROUP_BACK_ROW_MAX_Y
- buildGroupGeneration()
- Every caller of buildGroupGeneration()
- Family preset database schema
- Family preset seed files
- Supabase migrations
- Admin preset editor
- Preset validation
- Image provider integration
- Image generation job creation
- Image generation worker
- Reference image upload ordering
- Signed URL generation
- Output aspect ratio handling
- Prompt version selection
- Existing generation tests
- Existing documentation related to family presets

Inspect these documentation files if present:

- docs/family-presets-fix-v2.md
- docs/family-presets-fix-v3.md
- Any newer family portrait generation documentation

Trace the complete generation pipeline:

Customer uploads
→ Upload validation
→ Signed upload URLs
→ Group layout
→ Preset retrieval
→ Wardrobe validation
→ Prompt builder
→ Provider attachment list
→ Final provider request
→ Generated image

Identify any code that changes, appends, prepends, overrides,
duplicates, or otherwise transforms the generated prompt before
sending it to the image provider.

Do not assume that the prompt returned by buildGroupGeneration()
is necessarily the final provider prompt.

Check the actual provider request.

Preserve unrelated local changes and uncommitted user work.

---

# 3. IMPLEMENT GROUP LAYOUT PROMPT BUILDER V5

Create or update:

lib/group-layout-prompt-v5.ts

Use the repository's actual directory structure.

Keep the v4 implementation available for regression testing and
rollback.

Do not delete previous prompt versions unless explicitly required
by existing project conventions.

The v5 prompt builder must remain server-only.

Preserve the existing public API:

buildGroupGeneration({
  layout,
  uploadUrls,
  scenePrompt,
  groupScene,
})

Extend it with:

outputRatio?: string | null

Expected interface:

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
}

Use existing shared types where appropriate.

Do not create unnecessary duplicate interfaces.

Existing callers that do not provide outputRatio must continue
to work.

---

# 4. PROMPT ARCHITECTURE

The v5 final prompt must follow this section order:

1. Output task
2. Identity preservation
3. Subject placement
4. Body proportions and scale
5. Pose and expression
6. Wardrobe and styling
7. Camera, setting and lighting
8. Composition and focus
9. Photographic finish

Follow this semantic hierarchy:

WHO
→ WHERE
→ PHYSICAL SCALE
→ POSE
→ CLOTHING
→ ENVIRONMENT
→ FRAMING
→ PHOTOGRAPHIC FINISH

Each source must have a clearly defined responsibility.

## Source of truth

Reference images:
- Personal identity
- Recognizable facial geometry
- Apparent age
- Complexion
- Natural hair characteristics
- Distinctive personal features
- Prescription eyewear
- Recognizable body build where visible

Group layout:
- Reference-to-person mapping
- Person count
- Horizontal order
- Seated or standing row
- Relative placement
- Intentional asymmetry where represented by the resolver

group_seat:
- Furniture used by the arrangement

group_wardrobe:
- Clothing replacement policy
- Dress code
- Garment selection
- Fabric styling
- Color palette
- Exclusions

internal_prompt:
- Camera perspective
- Lens specification
- Environment
- Furniture appearance
- Lighting design
- Color grading
- Preset-specific visual atmosphere

output_ratio:
- Composition orientation
- Aspect ratio

Shared builder:
- Identity preservation instructions
- Natural anatomy
- Physical proportions
- Pose
- Composition
- Focus
- Photographic integration
- Final output restrictions

Avoid giving multiple sources competing ownership of the same
instruction.

---

# 5. IDENTITY PRESERVATION

Identity preservation is the highest-priority visual requirement.

The final prompt must clearly instruct the image model to:

- Match each reference person exclusively to their assigned image.
- Preserve recognizable facial shape.
- Preserve eye shape and spacing.
- Preserve nose, lips and jawline.
- Preserve natural facial asymmetry.
- Preserve apparent age.
- Preserve individual complexion.
- Preserve distinctive facial features.
- Preserve natural hair characteristics.
- Preserve prescription eyewear where present.
- Preserve meaningful personal and cultural features.
- Preserve recognizable body build where visible.

Do not introduce a customer ethnicity, age, gender, family role,
or relationship from preset example data.

Do not infer that a seated person is necessarily elderly.

Do not infer that a standing person is necessarily an adult.

Do not infer that a central standing person is necessarily a child.

Do not instruct the model to invent family resemblance between
customer reference identities.

Avoid instructions that encourage:

- Face blending
- Face swapping
- Facial averaging
- Artificial rejuvenation
- Facial reshaping
- Beauty filters
- Excessive skin smoothing

The reference images establish identity, not the original:

- Camera perspective
- Background
- Lighting
- Pose
- Magnification
- Composition

Clothing behavior must be determined separately by wardrobe mode.

---

# 6. HEAD-TO-BODY PROPORTION CORRECTION

The head-scale correction introduced in the existing v4 builder
must remain functionally protected.

This is a critical regression area.

Reference images may include:

- Close-up selfies
- Passport photos
- Cropped portraits
- Full-body photographs
- Different camera distances
- Different source-image resolutions
- Different focal lengths
- Different face-to-frame occupancy

The image model must not use source-image facial prominence as
the physical size of the person's head in the new portrait.

The v5 prompt must communicate these principles clearly:

1. Reference crop, magnification and selfie perspective do not
   determine physical subject scale.

2. Each head must be naturally proportioned to its own neck,
   shoulders and torso.

3. Each person's body is one coherent physical structure.

4. Camera perspective applies to each person's entire body as
   a unit.

5. Do not independently enlarge faces.

6. Do not force every head to the same size.

7. Respect natural differences in height, build, shoulder width
   and age-related body proportions.

8. Children must retain realistic child proportions.

9. Partially hidden standing bodies must retain natural torso
   length.

10. Avoid compressed torsos, stretched necks and artificially
    widened shoulders.

Do not encode rigid universal head-to-body ratios.

Do not hardcode adult proportions for all people.

Do not remove an important proportion safeguard simply to reduce
prompt length.

Consolidate redundant wording while retaining the intended
correction.

---

# 7. ATTACHMENT MAPPING — CRITICAL

Preserve the existing attachment mapping behavior.

The provider attachment array must be resolved before constructing
Image N prompt references.

The following invariant must always hold:

Image N === imageUrls[N - 1]

Reference numbering must depend on the final provider attachment
order, not on visual placement.

The following operations must never change provider image numbering:

- Sorting by horizontal position
- Separating seated and standing rows
- Reordering people visually
- Calculating relative standing positions

Preserve existing handling for:

- Non-sequential upload indexes
- Reordered uploads
- Duplicate person IDs
- Duplicate upload indexes
- Missing upload URLs
- Invalid upload indexes
- Invalid coordinates
- Empty person lists

Retain existing Mongolian validation messages where possible.

Do not mutate the original layout.people array.

Do not mutate uploadUrls.

Do not mutate shared cached wardrobe arrays.

Verify the image provider receives the returned imageUrls in
exactly the same order.

Do not sort or reconstruct the provider attachment list later
in the generation pipeline.

Do not add preset example images to customer reference uploads.

---

# 8. SPATIAL RESOLVER

Preserve the existing v4 spatial resolver as part of this v5
prompt-only refactor.

Keep existing behavior for:

- COLUMN_TOLERANCE
- GAP_MIDDLE
- GROUP_BACK_ROW_MAX_Y
- nearest()
- standingSpot()
- standingSpots()
- Direct positions
- Between positions
- Offset positions
- Direct-column ownership
- Left-to-right ordering
- Single-person horizontal zones
- Furniture naming
- Legacy sofa fallback

Do not introduce unrequested spatial behavior changes.

Do not silently redesign coordinate interpretation.

Support all current arrangements:

- Solo seated
- Solo standing
- All seated
- All standing
- Mixed seated and standing rows
- One seated and multiple standing
- Multiple seated and one standing
- Intentional asymmetric arrangements
- Multiple people sharing a wide gap
- Multiple standing people near the same seated column
- Named furniture
- Null furniture

The prompt must preserve the assigned row, relative position,
and left-to-right order.

Allow minor natural spacing and posture adjustments for face
visibility without changing the assigned arrangement or physical
proportions.

When the reference belongs to a child, do not solve occlusion
by artificially enlarging the child.

Known spatial limitations to document separately:

- A fixed direct-column tolerance may override a narrow gap.
- Relative row labels may lose some absolute horizontal spacing.
- Standing-only groups may still be placed behind furniture.

Document these as possible future v5.1 improvements.

Do not include these behavioral changes in v5 unless an existing
test or production requirement explicitly requires them.

---

# 9. WARDROBE MODES

Preserve all existing wardrobe modes:

- replace
- adaptive
- preserve

## 9.1 Replace

When mode === "replace":

- Replace every original reference outfit.
- Use the preset dressCode.
- Use the preset direction.
- Use a complementary selection from the preset palette.
- Apply the preset exclusions.
- Keep outfits coordinated but individually styled.
- Use appropriate garment sizing, textures and folds.
- Remove incidental bags and unrelated equipment.
- Do not change personal identity when changing clothing.

Avoid repeating the same clothing replacement instruction in
identity and wardrobe sections.

## 9.2 Adaptive

When mode === "adaptive":

- Retain original garments only when suitable for the intended
  styling, season, formality, palette and exclusions.
- Replace unsuitable or incomplete outfits.
- Apply dress code and palette consistently.

## 9.3 Preserve

When mode === "preserve":

- Preserve the person's original clothing.
- Preserve visible garment colors.
- Preserve recognizable garment details.
- Complete cropped garment portions naturally.

Do not inject:

- Replacement instructions
- Dress code restrictions
- Palette restrictions
- Clothing exclusions
- Generic accessory removal
- Instructions to coordinate or restyle all outfits

Ensure general output restrictions do not accidentally instruct
the model to remove existing garment details or existing logos
that preserve mode explicitly requires.

Use wording such as "No added text or logos" where appropriate.

## 9.4 Missing wardrobe

Use the existing validated DEFAULT_WARDROBE fallback.

Do not bypass the project's wardrobe validation.

Do not assume arbitrary database JSON is already valid.

Check that all supplied v5 wardrobe fields satisfy the project's
existing schema constraints, including:

- Maximum string length
- Maximum palette length
- Maximum exclusion count
- Supported modes

If the current schema rejects an intended valid preset, resolve
the issue deliberately and add tests.

Do not silently discard valid preset wardrobe configuration.

---

# 10. CAMERA AND PHOTOGRAPHY

The shared builder must not hardcode a universal lens.

The preset internal_prompt controls the camera perspective.

Do not append a competing focal length or camera angle.

Preserve the following intended photography specifications:

fam-001: 50mm, soft window daylight
fam-002: 50mm, high-key Scandinavian daylight
fam-003: 50mm, Japandi window light
fam-004: 55mm, controlled luxury editorial light
fam-005: 65mm, golden meadow backlight
fam-006: 55mm, Mongolian steppe afternoon light
fam-007: 70mm, mountain open shade
fam-008: 60mm, diffused lakeside daylight
fam-009: 75mm, golden desert rim light
fam-010: 40mm, reflected Mongolian ger daylight
fam-011: 40mm, diffused overhead ger daylight
fam-012: 45mm, controlled heritage interior lighting
fam-013: 70mm, high-key white studio
fam-014: 85mm, sculpted classic studio lighting
fam-015: 75mm, soft directional beige studio
fam-016: 60mm, pastel editorial studio
fam-017: 75mm, filtered autumn backlight
fam-018: 70mm, overcast snow-reflected daylight
fam-019: 75mm, diffused spring morning daylight
fam-020: 55mm, neutral key and festive practical lighting
fam-021: 65mm, window light and subtle separation lighting

The builder is responsible for ensuring:

- Realistic contact shadows
- Coherent camera projection
- Consistent illumination
- Consistent color temperature
- Individual complexion preservation
- Realistic natural skin texture
- Natural fabric texture
- Clean photographic integration

Avoid generic cinematic effects that override preset-specific
photography.

Do not add universal instructions such as:

- Extremely shallow depth of field
- Strong cinematic bokeh
- Shot at f/1.2
- Dramatic Hollywood lighting
- Heavy beauty retouching
- Perfect symmetrical faces
- Flawless plastic skin

---

# 11. COMPOSITION AND FOCUS

Implement arrangement-aware framing.

## Mixed rows

- Include the seated subjects' laps.
- Include naturally resting visible hands.
- Leave comfortable headroom above the highest head.
- Allow natural margins around the outer shoulders.

Use "highest head", not necessarily "tallest standing subject",
because standing people may include children.

## Seated only

- Include seated laps.
- Preserve natural resting hand positions.
- Leave appropriate headroom.

## Standing only with furniture

- Preserve current standing-behind-furniture behavior.
- Include the upper portion of the named furniture in the
  foreground.

## Standing only without furniture

- Use a balanced three-quarter portrait.

## General framing

- Adjust camera distance instead of compressing bodies.
- Avoid independently enlarging faces to fill the frame.
- Avoid awkward crops through hands, wrists, elbows and major
  joints.
- Avoid excessive empty background.
- Keep people visually prominent.

## Focus

- Keep every person's face and eyes sharply focused.
- For mixed rows, require sufficient depth of field across both
  physical depth planes.
- Background and nonessential decorations may soften naturally.
- Do not allow background blur instructions to blur standing
  people.

---

# 12. OUTPUT ASPECT RATIO

Add optional outputRatio support.

Examples:

4:3  → Horizontal landscape composition, 4:3 aspect ratio.
3:4  → Vertical portrait composition, 3:4 aspect ratio.
1:1  → Square composition, 1:1 aspect ratio.
16:9 → Horizontal landscape composition, 16:9 aspect ratio.
9:16 → Vertical portrait composition, 9:16 aspect ratio.

Validate provided ratios.

Reject invalid values such as:

- 0:3
- 4:0
- -1:2
- abc
- 4:
- :3

Missing, null or empty optional ratios should not add an aspect
ratio instruction.

Inspect the repository for any existing special ratio values
such as "auto" before changing behavior.

Pass the validated preset.output_ratio to the v5 builder through
the actual generation pipeline.

Verify the image provider request uses the corresponding supported
output dimensions or aspect ratio.

Prompt text must not be treated as a replacement for provider
resolution configuration.

Do not invent unsupported provider parameters.

If the provider cannot generate the exact requested aspect ratio,
preserve the existing supported behavior and document the limitation.

---

# 13. PRESET REFACTOR

Refactor all existing family preset records:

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

Use the supplied generate-family-presets-v5.mjs definitions as
the content baseline.

Keep the existing preset IDs.

Do not create replacement IDs.

Do not create duplicate records.

Do not modify unrelated preset categories.

## Fields intended for refactoring

- internal_prompt
- group_wardrobe
- group_seat
- example_output_prompt
- warnings_mn
- description_mn
- description_en

## Fields that must remain unchanged in existing records

- id
- category_id
- name_mn
- name_en
- output_ratio
- steps
- price_mnt
- eta_min
- example_output
- example_inputs
- options
- required_uploads
- sort_order
- created_at
- ai_model
- is_active
- required_min
- required_max
- example_type
- example_before
- public_discount_pct

Preserve actual existing database metadata rather than blindly
replacing it with generator defaults.

Do not overwrite newer production metadata with stale exported
values.

Preserve current active/inactive status.

The supplied baseline has these active presets:

- fam-001
- fam-002
- fam-013
- fam-016

All other supplied presets are inactive.

Do not activate inactive presets automatically.

Do not deactivate active presets.

All supplied family presets use:

- category_id: cat-family
- output_ratio: 4:3
- required_min: 2
- required_max: 5
- group_wardrobe.mode: replace

Preserve these values unless the actual existing repository
contains a documented intentional difference.

---

# 14. INTERNAL PROMPT RULES

Each preset's internal_prompt must focus exclusively on:

1. Camera position and focal length
2. Environment and furniture appearance
3. Lighting direction and lighting characteristics
4. Color treatment and preset-specific atmosphere

Do not include:

- Exact person count
- Fixed family roles
- Customer ethnicity
- Customer gender
- Fixed ages
- Grandfather/grandmother placement
- Seated and standing row definitions
- Image 1 / Image 2 references
- Identity preservation instructions
- Clothing replacement rules
- Universal anatomy corrections
- Generic skin texture instructions
- Generic hand correction instructions
- Aspect ratio instructions
- Generic output restrictions already handled by the builder

The preset may describe the furniture appearance, but it must
not introduce furniture conflicting with group_seat.

The internal_prompt must work with every supported customer layout
for that preset.

Do not assume that every family contains elderly people or children.

---

# 15. TRADITIONAL MONGOLIAN CLOTHING PRESETS

The following five presets require authentic Mongolian deels:

- fam-006
- fam-009
- fam-010
- fam-011
- fam-012

Use a shared traditional deel construction description where
appropriate.

Preserve the characteristic clothing requirements:

- Structured high standing collar
- Asymmetrical overlapping front
- Traditional Mongolian closure construction
- Traditional cloth fastenings
- Long sleeves
- Traditional waist sashes where appropriate
- Realistic woven fabric
- Age-appropriate tailoring
- Restrained decorative trim

Maintain preset-specific differences:

fam-006:
Summer-weight traditional Mongolian deels for the open steppe.

fam-009:
Warm earth-tone Mongolian deels with subtle decorative borders.

fam-010:
Traditional celebration deels for a Mongolian ger interior.

fam-011:
Light contemporary Mongolian deels with understated embroidery.

fam-012:
Premium silk or woven brocade Mongolian deels with controlled
traditional decoration.

Avoid:

- Generic fantasy costumes
- Incorrect non-Mongolian clothing silhouettes
- Excessive metallic decoration
- Theatrical costume styling
- Oversized ceremonial headwear that obscures identity

Keep clothing requirements inside group_wardrobe, not the
production internal_prompt.

Ensure traditional clothing construction is also included in
the corresponding standalone example_output_prompt.

---

# 16. EXAMPLE OUTPUT PROMPTS

Refactor example_output_prompt for all 21 presets.

Example generation and customer generation are separate workflows.

## Example generation

May include:

- Original generated people
- Mongolian family members
- Specific ages
- Specific family roles
- Specific example clothing
- Specific example person count
- Fixed example placement

## Customer generation

Must use:

- Customer reference identities
- Customer layout
- Preset internal_prompt
- Preset group_seat
- Preset group_wardrobe
- Preset output_ratio

Never append example_output_prompt to a customer generation prompt.

Never inject example_inputs into customer reference attachments.

Never use example_output as a customer identity reference.

Never transfer example-specific relationships, ethnicity, ages
or person counts into production generation.

Preserve the original intended example person count per preset:

fam-001: 4
fam-002: 5
fam-003: 3
fam-004: 4
fam-005: 5
fam-006: 4
fam-007: 5
fam-008: 3
fam-009: 4
fam-010: 5
fam-011: 3
fam-012: 4
fam-013: 5
fam-014: 4
fam-015: 3
fam-016: 5
fam-017: 4
fam-018: 5
fam-019: 3
fam-020: 5
fam-021: 4

Each standalone example_output_prompt must include:

- Original realistic Mongolian individuals
- Exact subject count
- Clear row and position definitions
- Correct clothing for each example person
- Distinct identities
- Natural elderly appearance
- Child-appropriate proportions when applicable
- Natural body scale
- Accurate furniture
- The preset's actual internal_prompt
- 4:3 landscape composition
- Sharp faces across both rows
- Photographic realism
- No added text, watermark, border or collage

Avoid repeating the same person count, ethnicity, clothing,
placement and anatomy instructions multiple times.

Use a shared example prompt builder during preset generation
where practical.

Avoid maintaining two independently written copies of the same
scene prompt.

The generated example_output_prompt must contain the corresponding
preset internal_prompt.

---

# 17. PRESET GENERATOR

Create or update a deterministic preset generator following
repository conventions.

Suggested path:

scripts/generate-family-presets-v5.mjs

Use the supplied generator as the baseline.

The generator must:

- Work without paid image API calls.
- Not require external network requests.
- Not require production database credentials.
- Produce all 21 family preset records.
- Preserve the existing database JSON schema.
- Generate valid UTF-8 JSON.
- Produce deterministic output.
- Avoid random IDs or timestamps.
- Avoid duplicate presets.
- Avoid duplicate palette entries.
- Avoid duplicate exclusion entries.
- Preserve Mongolian text correctly.
- Generate complete standalone example_output_prompt values.
- Validate all records before writing output.
- Produce a non-zero exit code on validation failure.

Prefer reading the existing canonical preset metadata rather than
duplicating metadata in several places, when the repository already
has a suitable source of truth.

Do not introduce multiple competing canonical preset data sources.

If the repository uses TypeScript-based seeds instead of standalone
JSON, adapt the generator to the existing conventions.

Generate a complete JSON artifact if appropriate:

family-presets-v5.json

Ensure generated files do not contain temporary helper fields such
as:

- example
- traditionalDeel
- internal helper functions
- generator-specific metadata

Generated database records must contain only supported schema fields.

Review the supplied generator for issues before committing it.

In particular:

- Avoid hardcoded values when existing metadata should be preserved.
- Avoid duplicate descriptions.
- Keep correct English grammar in generated example descriptions.
- Ensure all wardrobe palettes pass existing project validation.
- Ensure all example clothing is reasonably consistent with the
  corresponding wardrobe palette.
- Keep the generator output deterministic across repeated runs.

---

# 18. DATABASE MIGRATION

Inspect the actual database structure and migration conventions.

Create a safe, reviewable migration or existing-project-equivalent
data update for the 21 family presets.

Do not assume the table name without inspecting the repository.

Prefer a targeted update instead of full-record upsert for existing
production records.

The update must modify only:

- internal_prompt
- group_wardrobe
- group_seat
- example_output_prompt
- warnings_mn
- description_mn
- description_en

Scope updates to:

category_id = 'cat-family'

and the explicit fam-001 through fam-021 IDs.

Requirements:

- Idempotent updates where practical.
- Transactional migration when supported.
- Preserve columns outside the intended update set.
- Prevent unrelated categories from being modified.
- Prevent accidental insertions of duplicate records.
- Validate JSONB values with the correct database column types.
- Preserve existing created_at timestamps.
- Preserve existing example asset URLs.
- Preserve existing is_active flags.
- Do not reset pricing or discount configuration.
- Do not use destructive schema changes.
- Do not truncate tables.
- Do not delete existing records.

If an existing target record is unexpectedly missing, report the
missing ID rather than silently inserting a replacement record into
a live dataset.

Keep fresh-install seed generation separate from targeted updates
to existing records.

Do not automatically execute migrations against production or
remote databases.

Do not apply changes to a linked remote Supabase project.

Local migration testing is allowed where an isolated local database
is available.

Provide clear instructions for reviewing and manually applying the
migration.

Provide a rollback strategy.

If exact rollback values are unavailable, do not fabricate them.
Document the requirement to back up the seven target fields before
applying the migration.

---

# 19. VERSION SELECTION AND ROLLBACK

Integrate v5 into the existing version selection mechanism.

Make v5 the default for new family portrait generations.

Preserve existing explicit version selectors.

Existing calls should remain valid:

buildGroupGeneration(input)

Explicit v4 selection should remain possible for regression
testing and rollback.

Use existing project conventions for version configuration.

If the project already has an environment variable, feature flag,
or version configuration system, reuse it.

Do not introduce a second competing mechanism unnecessarily.

Where existing generation jobs persist the prompt or version,
preserve already queued job behavior.

Do not rewrite historical generation prompts.

Do not regenerate previous customer images.

Do not modify existing completed orders.

If cached preset data or prompt configuration exists, ensure the
new configuration is picked up through the project's normal cache
invalidation mechanism.

Do not disable caching globally.

---

# 20. FINAL PROVIDER REQUEST AUDIT

Inspect the final outgoing image provider request.

Confirm that:

- The selected prompt version is v5.
- The prompt contains the intended sections once.
- The preset internal_prompt is not accidentally appended twice.
- The customer reference image list is correct.
- Image N references match attachment order.
- The output ratio is consistent with provider settings.
- Wardrobe instructions are not overridden downstream.
- No example_output_prompt is included.
- No unrelated default scene is appended.
- No universal conflicting lens is appended.
- No generic prompt suffix duplicates the body instructions.
- No negative prompt conflicts with preserved identity or clothing.

Check whether the provider adapter truncates prompts or limits
the number of reference images.

Do not assume model capabilities based only on the model name.

Preserve the existing configured image model:

gpt-image-2.6-sunburst

Do not change provider, billing, generation steps, resolution
policy or quality settings unless a documented integration bug
requires a change.

Do not make paid image generation calls without explicit approval.

---

# 21. AUTOMATED TESTS

Use the project's existing test framework.

Add meaningful behavioral tests for the v5 implementation.

Do not rely only on full-prompt snapshots.

## 21.1 Subject count

Test:

- 1 person
- 2 people
- 3 people
- 4 people
- 5 people

Verify the correct number of reference attachments.

Verify the correct person count instruction.

## 21.2 Attachment ordering

Create a layout where visual order differs from upload order.

Example:

Person A:
- upload: 2
- x: 0.8

Person B:
- upload: 0
- x: 0.2

Person C:
- upload: 1
- x: 0.5

Verify:

- Final provider attachment order is correct.
- Image 1 still references Person A.
- Image 2 still references Person B.
- Image 3 still references Person C.
- Visual sorting does not reassign image numbers.

## 21.3 Layout variations

Test:

- Solo seated
- Solo standing
- Two seated
- Two standing
- Three seated
- Five standing
- Two seated and three standing
- One seated and four standing
- Four seated and one standing
- Direct placement
- Between placement
- Left offset
- Right offset
- Duplicate direct-column claims
- Intentional asymmetry
- Null furniture
- Legacy sofa fallback

Verify v4 spatial behavior remains unchanged.

## 21.4 Wardrobe

Test:

- replace
- adaptive
- preserve
- DEFAULT_WARDROBE
- Missing palette
- Empty palette
- Missing exclusions
- Empty exclusions
- Custom wardrobe direction
- Custom dress code
- Traditional Mongolian deel wardrobe

Verify preserve mode does not include replacement instructions,
palette restrictions or unrelated accessory removal.

## 21.5 Aspect ratios

Test:

- 4:3
- 3:4
- 1:1
- 16:9
- 9:16
- Missing ratio
- Null ratio
- Empty ratio
- Invalid ratio
- Zero width
- Zero height
- Whitespace around ratio values

## 21.6 Validation

Test:

- Empty layout
- Duplicate IDs
- Duplicate uploads
- Missing URLs
- Empty URLs
- Invalid coordinates
- Negative upload indexes
- Non-integer upload indexes

## 21.7 Prompt architecture

Verify that:

- Sections appear in the correct order.
- Each section title appears once.
- The preset scene appears exactly once.
- A preset-provided focal length is not overridden.
- The proportions section is present.
- The identity section is present.
- No fixed example identities appear in customer prompts.
- No original-person-generation instructions appear in customer
  prompts.
- No undefined, null, false or [object Object] text leaks into
  generated prompts.

## 21.8 Preset data

Test all 21 generated preset records.

Verify:

- Exactly 21 records.
- All expected IDs exist.
- IDs are unique.
- All records use cat-family.
- All required fields exist.
- All records pass existing preset validation.
- All wardrobe objects pass existing wardrobe validation.
- All example prompts include the matching scene.
- All example prompts include their correct person count.
- All example prompts use 4:3.
- All traditional deel presets contain appropriate construction
  instructions.
- All internal_prompt fields avoid fixed example people.
- Metadata outside the intended update set remains unchanged.

## 21.9 Integration matrix

Generate production prompts locally for every preset using:

Layout A:
- 2 people, all seated

Layout B:
- 3 people, 2 seated + 1 standing

Layout C:
- 4 people, 2 seated + 2 standing

Layout D:
- 5 people, 2 seated + 3 standing

Layout E:
- 5 people, all standing

This produces at least:

21 presets × 5 layouts = 105 prompt-generation test cases.

These are local prompt construction tests, not image generation
API calls.

Verify:

- No exceptions
- Correct attachment count
- Correct image references
- Correct scene selection
- Correct wardrobe selection
- Correct furniture
- Correct aspect ratio
- No unintended example-specific people
- No invalid prompt fragments

---

# 22. PROMPT LENGTH AND QUALITY REPORT

Compare v4 and v5 using the same controlled input.

At minimum, include these presets:

- fam-001
- fam-002
- fam-005
- fam-006
- fam-010
- fam-013
- fam-014
- fam-016
- fam-018

Use a five-person mixed-row layout.

Measure:

- Character count
- Word count
- Number of sections
- Repeated scene occurrences
- Attachment count

Report the actual measured reduction.

Do not fabricate measurements.

Only report token counts if the repository has a tokenizer
appropriate for the configured image model.

Do not claim that shorter prompts automatically produce better
images.

Do not claim visual quality improvements without actual image
generation comparisons.

Identity and physical proportion safeguards are more important
than achieving a specific prompt length.

---

# 23. DEVELOPER REVIEW ARTIFACTS

Create a human-readable sample of the final generated v5 prompt
using fake local reference URLs or abstract image labels.

At minimum include:

1. fam-002
   Five people
   Two seated and three standing
   4:3

2. fam-006
   Four people
   Two seated and two standing
   Traditional Mongolian deels

3. fam-013
   Five people
   Two seated and three standing
   White studio

4. fam-016
   Five people
   Two seated and three standing
   Pastel studio

5. fam-018
   Five people
   Winter clothing

Use the repository's documentation or fixture conventions.

Suggested directory:

docs/family-presets-v5/examples/

Do not include real customer images, signed URLs, credentials,
personal information or private generation data.

Also create a concise technical document:

docs/family-presets-v5.md

Document:

- Architecture
- Instruction ownership
- Changes from v4
- Aspect ratio handling
- Wardrobe behavior
- Preset generator usage
- Migration procedure
- Rollback procedure
- Test commands
- Current limitations
- Recommended visual A/B testing procedure

---

# 24. PRIVACY AND LOGGING

Do not log:

- Production signed image URLs
- Customer reference images
- Customer-uploaded filenames
- API keys
- Service-role credentials
- Raw database credentials
- Private customer information

Use mock attachment URLs for automated tests.

If debug logging is needed, prefer safe metadata:

- Prompt version
- Preset ID
- Subject count
- Prompt length
- Attachment count
- Output ratio
- Wardrobe mode
- Layout type

Do not enable verbose production logging by default.

---

# 25. NON-GOALS

Do not redesign unrelated application functionality.

Do not modify:

- Payment processing
- Credit accounting
- Product pricing
- Order creation logic
- Customer authentication
- Storage access policies
- Existing upload UI
- Layout editor UI
- Image provider model selection
- Unrelated portrait categories
- Existing example image URLs
- Historical customer generations
- Completed customer orders

Do not introduce unnecessary third-party dependencies.

Do not perform unrelated large-scale code cleanup.

Do not change database schema unless strictly required.

Do not create a new prompt management system when the existing
architecture can support v5.

Do not generate new example images automatically.

Do not make paid API calls.

Do not deploy.

Do not push commits.

Do not apply remote database migrations.

---

# 26. CODE QUALITY REQUIREMENTS

Follow the repository's existing:

- TypeScript configuration
- Naming conventions
- Formatting conventions
- Import conventions
- Server-only boundaries
- Validation patterns
- Error handling patterns
- Test framework
- Migration naming conventions
- Package manager

Avoid:

- any
- @ts-ignore
- Unnecessary non-null assertions
- Duplicated constants
- Dead code
- Unused imports
- Hardcoded file paths inconsistent with project structure
- Unnecessary abstractions
- Runtime mutation of shared preset data

Prefer small descriptive functions.

Keep generated prompt text deterministic for identical input.

Do not add decorative comments that obscure the implementation.

Keep comments focused on important behavioral invariants.

---

# 27. VERIFICATION

After implementing the changes, run the applicable project
verification commands.

Inspect package.json before choosing commands.

Run, where available:

- Type checking
- Linting
- Unit tests
- Integration tests
- Preset generator
- Generated JSON validation
- Production build
- Local migration verification

Use the actual package manager configured by the repository.

Review the final git diff.

Fix errors introduced by the changes.

Do not silently ignore test failures.

If a verification step cannot run because of missing environment
variables, unavailable services or pre-existing repository errors,
report the exact limitation.

Separate pre-existing failures from newly introduced failures.

Do not claim a command passed unless it was actually executed
successfully.

---

# 28. ACCEPTANCE CRITERIA

The task is complete when:

[ ] v5 prompt builder exists and is integrated.
[ ] v5 is the default for new family generations.
[ ] v4 remains available for rollback.
[ ] Existing callers remain compatible.
[ ] outputRatio is passed through the actual generation pipeline.
[ ] Provider attachment ordering is preserved.
[ ] All supported layouts continue to work.
[ ] v4 spatial resolver behavior is preserved.
[ ] Identity preservation instructions are consolidated.
[ ] Head-to-body correction remains protected.
[ ] Wardrobe modes behave correctly.
[ ] Preset lens specifications are not overwritten.
[ ] Scene instructions appear exactly once.
[ ] All 21 family presets are refactored.
[ ] All 21 example_output_prompt values are refactored.
[ ] Traditional Mongolian deel presets are handled correctly.
[ ] Unrelated preset metadata remains unchanged.
[ ] Existing asset URLs remain unchanged.
[ ] A safe migration or equivalent data update is prepared.
[ ] Automated tests cover critical regression areas.
[ ] At least 105 local preset-layout combinations are tested.
[ ] Generated prompt examples are available for review.
[ ] Technical documentation is updated.
[ ] Verification results are reported honestly.
[ ] No production deployment has occurred.
[ ] No remote database changes have occurred.
[ ] No paid image generation calls have occurred.

---

# 29. FINAL RESPONSE FORMAT

When implementation is complete, provide a concise final report
in Mongolian.

Use the following structure:

## 1. Хийсэн өөрчлөлт
- Main implementation changes
- Prompt architecture improvements
- Preset refactor summary

## 2. Өөрчлөгдсөн файлууд

| File | Status | Description |
|------|--------|-------------|
| ... | Created / Modified | ... |

## 3. Prompt builder v4 vs v5

| Preset | v4 words | v5 words | Reduction |
|--------|----------|----------|-----------|
| ... | ... | ... | ... |

Use actual measurements only.

## 4. Preset validation

- Total presets
- Active presets
- Inactive presets
- Traditional Mongolian deel presets
- Invalid presets
- Metadata preservation result

## 5. Test results

| Verification | Result |
|--------------|--------|
| TypeScript | PASS / FAIL / NOT RUN |
| Lint | PASS / FAIL / NOT RUN |
| Unit tests | PASS / FAIL / NOT RUN |
| Integration tests | PASS / FAIL / NOT RUN |
| 105 layout combinations | PASS / FAIL / NOT RUN |
| Generator validation | PASS / FAIL / NOT RUN |
| Production build | PASS / FAIL / NOT RUN |
| Local migration | PASS / FAIL / NOT RUN |

Include actual test counts.

## 6. Database migration

- Migration file path
- Updated fields
- Preserved fields
- Manual application instructions
- Rollback instructions

## 7. Final generated prompt

Show the complete final customer-generation prompt for:

- fam-002
- Five people
- Two seated
- Three standing
- 4:3 landscape

Use mock references.

## 8. Remaining risks

- Known spatial limitations
- Provider-specific limitations
- Visual quality testing still required
- Any unresolved issues

## 9. Manual next steps

List only actions that still require human approval, such as:

- Reviewing the migration
- Applying database updates
- Generating paid A/B test images
- Production deployment

Do not confuse successful prompt construction with successful
visual image generation.

Proceed with implementation now.
```