# Family Portrait Engine V2.1
## Head-to-Body Proportion Correction

**Priority:** High  
**Scope:** Head scale and anatomical proportionality only  
**Target:** Existing family portrait prompt builder

---

# 1. Objective

Improve the natural head-to-body proportions of generated family portraits without reducing facial identity accuracy.

The current portrait generation system successfully handles:

- Wardrobe replacement.
- Coordinated clothing.
- Subject placement.
- Seated and standing assignments.
- Reference image mapping.
- Environment generation.

However, multiple generated subjects appear to have disproportionately large heads relative to their necks, shoulders, chests and torsos.

This affects both seated and standing subjects.

The objective is to correct this specific issue while preserving the improvements already achieved.

---

# 2. Strict Scope

This task is exclusively about head-to-body proportions.

Do not modify:

- Database schema.
- Database migrations.
- Preset wardrobe configurations.
- Preset internal prompts.
- Preset example prompts.
- Aspect ratio handling.
- Output resolution.
- Camera framing instructions.
- Camera crop instructions.
- Headroom instructions.
- Provider image size configuration.
- Provider model selection.
- Attachment ordering.
- Subject layout coordinates.
- Seated or standing assignments.
- Existing wardrobe behavior.
- Existing payment or order logic.
- Image post-processing.
- Frontend functionality.

Aspect ratio auditing and framing correction will be handled in a separate future task.

Do not combine those tasks with this change.

---

# 3. Observed Regression

A recent five-person portrait generated using the following preset demonstrates the issue:

```text
Preset ID: fam-013
Preset name: Pure White Studio
Layout: Two seated subjects and three standing subjects
```

Visual observations:

- The front-left seated subject appears naturally proportioned.
- The remaining four subjects appear to have slightly oversized heads relative to their bodies.
- Several subjects have compressed-looking neck-to-shoulder transitions.
- Some heads dominate their corresponding upper-body silhouettes.
- The problem affects both visual rows.

This is a visual regression example, not a layout-specific rule.

Do not hardcode any correction for:

- A particular image number.
- A particular person.
- A particular preset.
- A particular gender.
- A particular age.
- A particular row position.

The solution must generalize across all supported portrait layouts.

Do not instruct the model to match every person's head size to the front-left subject.

Natural individual differences must remain intact.

---

# 4. Core Principle

Separate facial identity from absolute head scale.

Reference images define:

- Facial identity.
- Internal facial geometry.
- Recognizable facial shape.
- Eye shape and spacing.
- Nose shape.
- Lips.
- Jawline.
- Apparent age.
- Complexion.
- Hair characteristics.
- Distinctive individual features.
- Natural body build where reliably visible.

Reference images must not determine:

- Absolute head size in the generated composition.
- Head-to-frame occupancy.
- Face-to-canvas ratio.
- Source camera distance.
- Source selfie perspective.
- Source crop.
- Source-image magnification.
- Source photograph's relative facial prominence.

The generated photograph must determine head scale using:

- The person's natural anatomical build.
- Age-appropriate body proportions.
- Neck structure.
- Shoulder structure.
- Ribcage and chest scale.
- Upper torso dimensions.
- The shared camera perspective.
- The person's physical depth within the group.

Preserve facial geometry independently from the overall physical scale of the head.

---

# 5. Repository Inspection

Locate the current implementations of:

```text
buildIdentity
buildAnatomy
buildRealism
buildPose
buildFraming
composePrompt
PortraitContext
buildGroupGeneration
```

Read the entire current prompt composition before making changes.

Search for all existing instructions involving:

```text
head size
face size
facial proportions
head-to-body
head-to-frame
neck length
shoulder width
body build
facial geometry
source perspective
enlarge faces
standing proportions
anatomical proportions
```

Identify duplicate or contradictory instructions.

Modify the existing relevant instructions rather than appending large additional paragraphs.

---

# 6. Identity Instruction Correction

Update the identity section to explicitly distinguish facial identity from physical head scale.

Preserving a person's identity does not require reproducing the amount of space their face occupies in the original uploaded photograph.

This is especially important for:

- Selfies.
- Close-up references.
- Passport-style portraits.
- Cropped portraits.
- Images captured at short camera distances.
- References with different magnification levels.
- Images containing only the face and shoulders.

Add the following semantic instruction to the identity section.

```text
Preserve each person's internal facial geometry,
recognizable facial shape and distinctive features
independently of the overall scale of their head.

Use the reference photographs to establish identity,
not absolute head size or facial prominence within
the composition.

Disregard differences in reference-image crop,
magnification, selfie perspective and head-to-frame
occupancy when determining the physical scale of
each subject in the new photograph.
```

Integrate this naturally with the existing identity function.

Avoid duplicating the existing source-perspective instruction.

An example implementation follows.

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

      "Preserve internal facial geometry and recognizable facial shape independently of the overall physical scale of the head.",

      "Use the references to establish identity, not absolute head size or facial prominence within the new composition.",

      "Disregard differences in source-image crop, magnification, selfie perspective and head-to-frame occupancy when determining physical subject scale.",

      !ctx.solo &&
        "Keep identities distinct without blending, swapping or averaging facial features.",

      mode === "replace" &&
        "The reference images establish personal identity, not wardrobe. Reconstruct clothing and pose specifically for the new portrait session.",

      mode === "adaptive" &&
        "Reference clothing is secondary to the intended styling of the new portrait.",

      "Use the new scene's camera perspective and illumination.",
    ),
  );
}
```

Preserve the existing wardrobe-mode handling if the actual implementation differs.

Do not remove existing identity preservation requirements.

Do not introduce facial reshaping instructions.

---

# 7. Anatomical Scale Correction

Refactor the existing anatomy section.

The current implementation may contain general instructions such as:

```text
Maintain natural anatomical proportions.

Do not independently enlarge faces.
```

These instructions are too general for the observed regression.

Replace them with more explicit relational anatomical guidance.

## 7.1. Body-relative head scale

The generated head must be scaled relative to the person's entire anatomical structure rather than the size of their face in a reference photograph.

Use:

```text
Establish each person's natural body structure and
overall physical scale as a coherent whole.

Scale the head naturally in relation to that person's
own neck, shoulder structure, ribcage, chest and torso.

The head must appear proportionate to the supporting
body rather than visually dominant over it.
```

## 7.2. Head and body integration

Use:

```text
Maintain a continuous, believable anatomical transition
from the skull through the neck, collarbones, shoulders
and upper torso.

The head should appear naturally supported by the body,
not independently enlarged or attached to a smaller torso.
```

## 7.3. Preserve individual build

Do not compensate for an oversized head by artificially widening the body.

Do not artificially:

- Broaden shoulders.
- Increase muscle mass.
- Inflate the chest.
- Lengthen the neck.
- Stretch the torso.
- Slim the face.
- Narrow the skull.
- Change the jawline.

Use:

```text
Preserve individual body build and natural facial shape.
Resolve proportional imbalance through coherent overall
anatomical scaling rather than widening shoulders,
lengthening necks or reshaping faces.
```

## 7.4. Age-appropriate proportions

Maintain appropriate anatomical differences between:

- Children.
- Adolescents.
- Adults.
- Elderly individuals.

Children naturally have different head-to-body proportions than adults.

Do not impose adult proportions on children.

Do not use a universal numerical body ratio.

Use:

```text
Respect age-appropriate anatomical differences,
including the naturally different head-to-body
proportions of children and adults.
```

## 7.5. Individual variation

Do not normalize every head to the same physical size.

Use:

```text
Preserve natural individual differences in head size,
body build, shoulder structure and height instead of
equalizing or independently magnifying faces.
```

---

# 8. Recommended buildAnatomy Implementation

Use the following as the reference implementation.

Adapt helper names and styles to the existing codebase.

```ts
function buildAnatomy(
  ctx: PortraitContext,
): string {
  return section(
    "Anatomical scale and body proportions",

    sentences(
      "Construct each person as a complete, physically coherent human body with natural, age-appropriate proportions.",

      "Establish the person's overall body structure and physical scale as a coherent whole.",

      "Scale each head naturally in relation to its own neck, collarbones, shoulder structure, ribcage, chest and torso, rather than according to facial prominence in the reference photograph.",

      "Keep the head proportionate to the supporting body without an oversized-head or undersized-torso appearance.",

      "Maintain a continuous anatomical transition from the skull through the neck, collarbones and shoulders into the upper torso.",

      "Preserve individual facial shape and recognizable body build without artificially widening shoulders, stretching necks, compressing torsos or reshaping faces.",

      !ctx.solo &&
        "Respect natural differences in head size, body build and height across individuals rather than equalizing or independently magnifying faces.",

      "Maintain age-appropriate head-to-body proportions, including the naturally different proportions of children when present.",

      ctx.mixedRows &&
        "Standing subjects retain their full natural torso length and coherent body structure even where partially hidden behind seated subjects or furniture.",

      ctx.mixedRows &&
        "Apply natural physical occlusion without shortening or flattening the underlying standing bodies.",

      ctx.standing.length > 1 &&
        "Allow standing head heights and shoulder lines to vary naturally with individual height and posture.",

      "Maintain anatomically connected shoulders, elbows, forearms, wrists and hands, including partially occluded limbs.",
    ),
  );
}
```

The implementation may be semantically compressed if equivalent meaning is preserved.

Avoid unnecessary duplication.

Do not weaken existing limb integrity instructions.

---

# 9. Shared Camera Perspective and Subject Scale

Review the existing photographic realism section.

A family portrait is captured through one camera, with one consistent perspective projection.

Different uploaded references may have been photographed with very different lenses and camera distances.

The generated subjects must not inherit those independent source-camera scales.

Add or consolidate the following instruction:

```text
Render every subject through the same camera projection
and coherent real-world scale, regardless of the original
reference photograph's magnification or camera distance.
```

For mixed-row arrangements:

```text
Apply natural perspective scaling to the entire body
of each standing subject according to their slightly
greater distance from the camera.

The head, shoulders and torso must share the same
perspective scaling.
```

Important:

The requested scale relationship applies to the whole subject.

Do not artificially reduce only the heads of standing people.

Do not force every standing head to be smaller than every seated head.

Natural differences in head size and physical build must remain visible.

Suggested code:

```ts
!ctx.solo &&
  "Render every subject through one consistent camera projection and coherent real-world scale, independent of the original reference photograph's magnification.",

ctx.mixedRows &&
  "Apply natural depth-dependent perspective scaling to each subject's entire body, keeping the head, shoulders and torso at the same physical scale relative to one another.",
```

Integrate these into `buildRealism()`.

Do not append multiple redundant perspective instructions.

---

# 10. Prompt Composition Order

Anatomical proportionality is a higher priority than decorative styling.

If compatible with the existing implementation, position the anatomy section immediately after identity and layout.

Recommended order:

```ts
function composePrompt(
  ctx: PortraitContext,
): string {
  return paragraphs(
    buildTask(ctx),

    buildIdentity(ctx),

    buildLayout(ctx),

    buildAnatomy(ctx),

    buildWardrobe(ctx),

    buildPose(ctx),

    buildScene(ctx),

    buildFraming(ctx),

    buildRealism(ctx),
  );
}
```

The objective is to establish the intended body structure before decorative clothing instructions.

Do not assume prompt order guarantees model compliance.

Preserve the contents of the existing framing function.

Do not change any camera crop or output placement instructions as part of this task.

---

# 11. Prohibited Fixes

Do not implement any of the following approaches.

## 11.1. Global head reduction

Do not use:

```text
Make everyone's head 15% smaller.
```

or:

```text
Reduce every face by 10%.
```

The problem does not affect every person equally.

A universal reduction may introduce undersized heads and reduce identity fidelity.

## 11.2. Fixed row-wide head reduction

Do not use:

```text
Make all standing heads 20% smaller.
```

The observed problem affects both seated and standing subjects.

Perspective differences must apply to complete bodies, not isolated heads.

## 11.3. Universal head-to-body ratio

Do not use:

```text
Every person must be exactly 7.5 heads tall.
```

or:

```text
Every shoulder width must equal exactly three head widths.
```

Human proportions vary by:

- Age.
- Build.
- Individual anatomy.
- Posture.
- Body orientation.
- Apparent perspective.

Rigid numerical ratios are particularly unsuitable for seated subjects and partially occluded bodies.

## 11.4. Artificial shoulder enlargement

Do not use:

```text
Give everyone wider shoulders.
```

Do not compensate for oversized heads by making subjects broader, heavier or more muscular.

## 11.5. Facial modification

Do not use:

```text
Make faces narrower.

Slim the cheeks.

Reduce the jawline.

Make the face smaller and more attractive.
```

These instructions can damage personal identity.

The objective is physical scale correction, not beauty enhancement.

## 11.6. Equalizing heads

Do not use:

```text
Make everyone's head the same size.
```

Every subject must preserve natural individual differences.

## 11.7. Image-number-specific correction

Do not use:

```text
Make Image 1 smaller.

Keep Image 2 unchanged.

Reduce Image 3's head size.
```

The solution must remain reusable across arbitrary user layouts.

## 11.8. Framing changes

Do not attempt to solve this issue by:

- Zooming out.
- Increasing headroom.
- Changing aspect ratio.
- Changing focal length.
- Altering camera crop.
- Expanding the canvas.
- Adding borders.
- Resizing output images.

Those are separate future tasks.

This task concerns the anatomical relationship between the head and its supporting body.

---

# 12. Preserve Existing Functionality

The following must continue working without behavioral regressions:

- Correct identity mapping.
- Exact subject count.
- Reference attachment order.
- Individual facial identity.
- Apparent age preservation.
- Natural skin color.
- Prescription eyewear.
- Original recognizable build.
- Wardrobe replacement mode.
- Adaptive wardrobe mode.
- Preserve wardrobe mode.
- Traditional Mongolian clothing presets.
- Winter outerwear presets.
- Semi-formal studio presets.
- Seated and standing layout logic.
- Relative subject positioning.
- Intentional asymmetry.
- Named furniture.
- Existing scene illumination.

Do not revert successful wardrobe changes.

Do not edit the wardrobe catalog.

---

# 13. Prompt Efficiency

The goal is better instruction quality, not simply a longer prompt.

Review the current generated prompt before applying modifications.

Remove or consolidate obsolete overlapping instructions where appropriate.

Avoid adding the same head-scale requirement to every prompt section.

Prefer three distinct responsibilities:

## Identity

```text
Reference images establish identity,
not absolute head scale.
```

## Anatomy

```text
Head scale is determined by the subject's own
physical body structure.
```

## Perspective

```text
The whole body shares one consistent camera
projection and physical scale.
```

Each responsibility should have one primary location.

Do not add unrelated quality or styling instructions.

Report prompt length before and after the change.

---

# 14. Automated Test Requirements

Add regression tests using the existing test framework.

## 14.1. Identity and scale separation

Verify the generated prompt contains semantic instructions indicating:

- Facial identity is preserved.
- Internal facial geometry is preserved.
- Reference-image magnification is not used as absolute head scale.
- Reference crop does not determine physical head size.
- Source selfie perspective does not dictate the new body proportions.

## 14.2. Body-relative head scale

Verify the generated prompt establishes the relationship between:

- Head.
- Neck.
- Shoulders.
- Chest.
- Torso.

Verify that natural individual body build remains preserved.

## 14.3. Mixed-row perspective

For mixed seated and standing layouts, verify:

- Natural torso length remains specified.
- Physical occlusion remains specified.
- Complete-body perspective scaling is specified.
- Standing head size is not independently reduced.

## 14.4. All-seated layouts

Verify:

- Anatomical scale instructions remain present.
- No nonexistent standing subject instructions appear.

## 14.5. All-standing layouts

Verify:

- Anatomical scale instructions remain present.
- No nonexistent seated subject instructions appear.

## 14.6. Children and adults

Verify:

- Age-appropriate anatomical variation is supported.
- No universal adult body ratio is imposed.
- No fixed numerical head ratio is present.

## 14.7. Wardrobe regression

Verify fam-013 still generates:

- Replace mode.
- Semi-formal studio dress code.
- Configured color palette.
- Configured clothing exclusions.

Verify no wardrobe configuration changes occur.

## 14.8. Framing regression

Verify the actual framing section remains identical before and after this task.

Verify existing output ratio and provider image-size configuration remain unchanged.

## 14.9. Prohibited instructions

Verify the generated prompt does not contain hardcoded:

- Head reduction percentages.
- Position-specific head modifications.
- Uniform head sizes.
- Artificial shoulder enlargement.
- Facial slimming requirements.
- Fixed adult body ratios.

---

# 15. Required Prompt Preview

Generate a development-only prompt preview using the existing Pure White Studio preset:

```text
fam-013
```

Use a representative five-person layout:

```text
         Image 3     Image 4     Image 5

               Image 1     Image 2
```

Use mock reference URLs.

Do not call the image generation provider.

Provide the final generated text for these sections:

```text
Reference identity

Anatomical scale and body proportions

Photographic realism
```

Verify:

- Identity instructions remain strong.
- Physical scale is separated from reference crop.
- Head scale is relative to individual body structure.
- Mixed-row perspective applies to the complete body.
- No unintended wardrobe changes.
- No framing changes.
- No image-number-specific scale corrections.

---

# 16. Manual Visual Evaluation Protocol

Do not automatically trigger paid image generation.

After implementation, visual testing will be performed separately.

Use the same authorized reference images, layout, preset and generation settings for comparison.

## Variant A

Existing V2 prompt.

## Variant B

V2.1 with identity-scale separation and revised anatomy.

## Variant C

V2.1 with revised anatomy and shared camera projection instructions.

Keep unchanged:

- Reference images.
- Reference order.
- Subject layout.
- Wardrobe configuration.
- Aspect ratio.
- Framing.
- Provider model.
- Provider quality settings.
- Resolution.
- Seed, if supported.

When possible, compare multiple outputs rather than relying on a single stochastic sample.

## Evaluation criteria

Assess each person individually.

| Metric | Score |
|---|---|
| Facial identity fidelity | /10 |
| Head-to-body relationship | /10 |
| Neck-to-shoulder transition | /10 |
| Natural shoulder structure | /10 |
| Apparent torso scale | /10 |
| Preservation of individual build | /10 |
| Perspective consistency | /10 |
| Natural age-appropriate proportions | /10 |

Check whether the correction introduces:

- Undersized heads.
- Narrowed faces.
- Altered jawlines.
- Artificially broad shoulders.
- Elongated necks.
- Lost facial identity.
- Overly muscular bodies.
- New wardrobe regressions.
- Unnatural differences between rows.

The objective is natural proportionality, not universally smaller heads.

---

# 17. Acceptance Criteria

The implementation is complete when:

- [ ] Identity preservation is separated from absolute head scale.
- [ ] Reference-image crop is not treated as a physical scale reference.
- [ ] Source-image magnification is explicitly distinguished from new portrait scale.
- [ ] The head is anatomically related to each person's own body.
- [ ] Natural neck-to-shoulder transitions are required.
- [ ] Individual build remains preserved.
- [ ] Age-appropriate proportions are supported.
- [ ] Mixed-row perspective applies to complete subjects.
- [ ] Existing torso occlusion instructions remain intact.
- [ ] Existing wardrobe functionality remains intact.
- [ ] Existing layout behavior remains intact.
- [ ] Existing framing instructions are unchanged.
- [ ] Aspect ratio handling is unchanged.
- [ ] No database changes are introduced.
- [ ] No provider setting changes are introduced.
- [ ] Automated tests are added or updated.
- [ ] Available type checking and tests are executed.
- [ ] A representative prompt preview is provided.

Visual effectiveness must be evaluated separately.

Do not claim that prompt-level changes guarantee correct anatomy.

---

# 18. Required Final Report

Report:

1. Files modified.
2. Existing head-scale instructions identified.
3. Duplicate or conflicting instructions removed.
4. New identity-scale separation instructions.
5. New anatomical proportionality instructions.
6. New whole-body perspective instructions.
7. Prompt character and word count before and after.
8. Representative generated prompt preview.
9. Automated test results.
10. Any remaining limitations.

Explicitly confirm:

```text
Database schema: UNCHANGED

Wardrobe configurations: UNCHANGED

Attachment order: UNCHANGED

Layout calculations: UNCHANGED

Aspect ratio handling: UNCHANGED

Framing instructions: UNCHANGED

Provider configuration: UNCHANGED
```

If any unrelated changes are necessary, explain them before implementing them.

Do not perform paid generation requests without authorization.

---

# 19. Final Principle

Preserve who the person is.

Do not preserve how large their face appeared in
the source photograph.

Preserve the internal proportions of their face.

Determine the overall physical head scale from their
own natural anatomy and the shared camera perspective.

The final head must belong naturally to the body,
not appear independently scaled for facial visibility.
````

---

## Agent-д өгөх execution prompt

```text
Read HEAD_BODY_PROPORTION_FIX.md and implement the
specified V2.1 anatomical proportion correction in
the existing family portrait prompt builder.

The current wardrobe replacement implementation is
working well. Do not modify it.

The observed problem is that several subjects have
slightly oversized heads relative to their own bodies,
including both seated and standing subjects.

Focus exclusively on:

1. Separating facial identity preservation from
   absolute reference-image head scale.

2. Preventing source selfie magnification and image
   crop from determining generated head proportions.

3. Establishing a natural anatomical relationship
   between each subject's head, neck, shoulders,
   chest and torso.

4. Applying consistent whole-body perspective scaling
   across all subjects.

Inspect existing instructions first. Replace or
consolidate overlapping instructions instead of
blindly appending additional prompt paragraphs.

Do not use hardcoded head reduction percentages.

Do not change facial shape or individual body build.

Do not modify database schema, preset data, wardrobe
configuration, provider settings or layout calculations.

IMPORTANT:
Do not perform aspect ratio auditing or framing
correction in this task. Those will be handled
separately after evaluating this change.

Keep buildFraming() unchanged.

Implement the changes, add regression tests,
run available checks, and provide the actual
generated prompt preview for fam-013 with five
subjects arranged in two rows.

Do not invoke paid image generation.