# Family presets v5

Group-layout prompt **v5** and the 21 refactored `cat-family` presets
(task spec: `docs/family-presets-fix-v4.md`).

## Architecture

```
order (layout, ratio) ─┐
preset (internal_prompt, group_seat, group_wardrobe) ─┤
                       ▼
runGeneration()  src/app/actions/generation.ts
  └─ buildGroupGeneration()      src/lib/group-layout-prompt.ts   (version dispatcher)
       └─ v5 builder             src/lib/group-layout-prompt-v5.ts
  └─ callAI()                    src/lib/ai/generate.ts            (gpt-image-2.6-sunburst)
```

- `buildGroupGeneration(input)` keeps its signature. It returns
  `{ imageUrls, prompt }`, with `imageUrls` already in prompt order: Image N is
  the N-th attachment.
- The dispatcher selects the version with `GROUP_PROMPT_VERSION`. Leaving it
  unset uses **v5**; `v4` (or v1–v3) can be selected explicitly. No other
  switch was added.
- Data lives in `presets`: `internal_prompt` holds the scene, `group_seat` the
  furniture, and `group_wardrobe` the clothing (jsonb, validated by
  `src/lib/group-wardrobe.ts` and the `presets_group_wardrobe_valid` check).
- `example_output_prompt` is only used to create the catalog example image. It
  never reaches customer generation.

## Instruction ownership

| Topic | Owner |
|---|---|
| Identity, subject count, attachment mapping | v5 builder |
| Placement (rows, seats, "behind Image N") | v5 builder (resolver unchanged from v4) |
| Head-to-body proportion, scale | v5 builder |
| Pose and expression | v5 builder |
| Clothing | `group_wardrobe`, rendered by the builder |
| Camera lens, setting, light | preset `internal_prompt` (the builder adds no lens) |
| Composition, aspect ratio, focus | v5 builder (ratio from the order) |
| Photographic finish | v5 builder |

`internal_prompt` holds only the camera, scene and lighting. It contains no
people, no counts, no "Image N" and no ratio. The generator and the check
script enforce this.

## Changes from v4

- **Section order:**
  1. Identity preservation
  2. Subject placement
  3. Body proportions and scale
  4. Pose and expression
  5. Wardrobe (and styling)
  6. Camera, setting and lighting
  7. Composition and focus
  8. Photographic finish

  Each section appears once. The scene appears exactly once.
- **Identity rules** that v4 repeated are merged into one section.
- **Head-to-body correction is kept:** each head matches its own body, torso
  length is preserved for partly hidden people, and bodies are kept coherent,
  with no compressed torsos, stretched necks or widened shoulders.
- **New instructions:**
  - framing includes "naturally resting hands" when people are seated;
  - "keep the people visually prominent without excessive empty background";
  - clothing changes must not change identity.
- **Spatial resolver:** identical to v4. The check script compares v4 and v5
  placement on 15 layouts × 3 furniture variants.
- **Length:** a five-person 2+3 prompt is about 32–41 % shorter than v4 (see
  the table below).

| Preset | v4 chars / words (current data) | v5 chars / words (new data) | Change |
|---|---|---|---|
| fam-001 | 8,487 / 1,171 | 5,766 / 813 | −32 % |
| fam-002 | 8,898 / 1,240 | 5,799 / 825 | −35 % |
| fam-005 | 10,134 / 1,405 | 6,022 / 843 | −41 % |
| fam-006 | 9,359 / 1,283 | 6,219 / 866 | −34 % |
| fam-010 | 9,464 / 1,304 | 6,395 / 894 | −32 % |
| fam-013 | 9,721 / 1,339 | 6,120 / 852 | −37 % |
| fam-014 | 9,386 / 1,292 | 6,013 / 845 | −36 % |
| fam-016 | 9,281 / 1,275 | 5,952 / 837 | −36 % |
| fam-018 | 9,234 / 1,282 | 5,921 / 840 | −36 % |

Shorter prompts do not by themselves mean better images. Visual quality still
has to be compared on real generations (see A/B below). No token counts are
given: the repo has no tokenizer for this model.

## Aspect ratio handling

- `runGeneration` passes the order's `options.ratio` as `outputRatio`. That is
  the same value `ratioToSize()` maps to the provider `size`, so the prompt
  and the request agree.
- `promptOutputRatio()` in the dispatcher normalises the value:
  - a valid ratio is trimmed, e.g. `" 4 : 3 "` → `4:3`;
  - anything else — `"Original"`, empty, zero or garbage — becomes `null`, so
    the prompt simply has no ratio line instead of failing a paid order.
- If the v5 builder is called directly with an invalid ratio, it throws
  `Зургийн харьцаа буруу байна.`.
- The prompt wording depends on the ratio shape:
  - wider than tall → "Horizontal landscape composition";
  - taller than wide → "Vertical portrait composition";
  - equal sides → "Square composition".
- All 21 family presets have `output_ratio` 4:3. Customers can still choose
  another ratio in the generate form.

## Wardrobe behavior

| Mode | Prompt |
|---|---|
| `replace` | Replaces everyone's clothing, using the dress code, direction, palette and exclusions; omits incidental accessories. |
| `adaptive` | Keeps reference clothing only when it fits the dress code; otherwise replaces it. |
| `preserve` | Keeps the original clothing; no dress code, palette or exclusions. |
| missing or invalid | Falls back to `DEFAULT_WARDROBE` (adaptive, polished age-appropriate clothing). A malformed DB value is logged as a warning. |

- All 21 v5 presets use `replace`.
- Five presets carry the full Mongolian deel construction in
  `group_wardrobe.direction`: fam-006, 009, 010, 011 and 012. The construction
  covers the high standing collar, the asymmetrical overlapping front, the
  fastenings, long sleeves and sashes.

## Preset generator

The generator is `scripts/generate-family-presets-v5.mjs`. It is
deterministic, runs offline and makes no API calls.

```bash
# full records → docs/family-presets-v5/family-presets-v5.json
node scripts/generate-family-presets-v5.mjs

# with a DB export: fails if any field outside the seven refactored ones differs,
# and writes the migration with real rollback values
node scripts/generate-family-presets-v5.mjs --base presets-export.json \
  --sql supabase/migrations/0036_family_presets_v5.sql
```

- The generator validates:
  - 21 unique ids;
  - required text;
  - wardrobe limits, mirroring `WARDROBE_LIMITS`;
  - case-insensitive duplicates;
  - scene prompts free of people, counts and ratio;
  - deel construction in the deel presets;
  - each example prompt contains its scene, furniture and 4:3.
- Any failure exits with a non-zero status.
- `scripts/family-example-prompts.mjs` is superseded; it is kept only for
  reference.
- The `--base` export is a JSON array of the `cat-family` rows from `presets`
  (`select=*`). It must stay out of the public repo.

## Migration

The migration is `supabase/migrations/0036_family_presets_v5.sql`. The
generator produces it; edit the generator, not the SQL.

- **What it updates:** only `internal_prompt`, `group_wardrobe`, `group_seat`,
  `example_output_prompt`, `warnings_mn`, `description_mn` and
  `description_en`, for `fam-001`…`fam-021` with `category_id = 'cat-family'`.
- **What it never touches:** ids, names, price, discount, `is_active`, example
  images, `ai_model`, `created_at` and `sort_order`.
- **Safety:**
  - it runs in one transaction;
  - it aborts with the missing id if any of the 21 rows is absent;
  - it never inserts or deletes;
  - re-running it is a no-op.
- **Applying it:**
  1. Review the SQL.
  2. Back up the seven fields. The rollback block was exported from
     production on 2026-12-15; re-export if presets were edited since.
  3. Run the file in the Supabase SQL editor or with `psql`.
  4. The catalog cache (`src/lib/catalog.ts`, 60 s TTL) picks up the change by
     itself. Prompt fields are read fresh on every order.
- **Tested** on an in-memory Postgres (PGlite) copy of the 21 rows plus an
  unrelated row, with the `presets_group_wardrobe_valid` constraint. The test
  covered apply, untouched columns and categories, idempotent re-run, rollback
  and the missing-row abort.

## Rollback

- **Prompt only:** set `GROUP_PROMPT_VERSION=v4` in Vercel and redeploy. v4
  reads the same columns, so it works with either data set.
- **Data:** run the commented rollback block at the end of migration 0036. It
  restores the previous values of the seven fields.
- **Old orders:** completed and historical generations are not touched. The
  prompt is not stored per order; the version shows in the
  `generation.ai_call` log as `promptVersion`.

## Tests

The repo has no test runner, so the checks are tsx scripts.

```bash
node scripts/generate-family-presets-v5.mjs
NODE_OPTIONS=--conditions=react-server npx -y tsx --tsconfig tsconfig.json \
  scripts/family-presets-v5-check.ts [--base presets-export.json] [--examples docs/family-presets-v5/examples]
NODE_OPTIONS=--conditions=react-server npx -y tsx --tsconfig tsconfig.json \
  scripts/group-prompt-check.ts          # v1–v4 regression + dispatcher
npx tsc --noEmit && npm run lint
```

`family-presets-v5-check.ts` covers spec §21:
- 1–5 subjects;
- attachment order;
- 15 layouts, with placement equivalence to v4;
- wardrobe modes;
- ratios;
- validation errors;
- section architecture;
- preset data;
- the 21 × 5 = 105 preset/layout matrix.

The review prompts in `docs/family-presets-v5/examples/` come from the same
script, using mock URLs.

## Logging

`generation.ai_call` logs only safe metadata:
- `promptVersion`
- the number of people (attachments)
- prompt length
- the normalised ratio
- the wardrobe mode

It logs no URLs, prompt text or customer data.

## Current limitations

- Placement is described in words. The model may still swap neighbours or
  drift on large groups, so a visual check is needed.
- `gpt-image-2.6-sunburst` maps ratios to three sizes (1024², 1536×1024,
  1024×1536). A 16:9 request gets 3:2 pixels while the prompt says 16:9.
- Example prompts describe fixed fictional families (3–5 people). The catalog
  example images still have to be regenerated by hand after the migration.
- Image quality is unverified: no paid generations were made.

## Recommended visual A/B procedure

1. Use the same 3–5 consenting test reference sets. Include a child, a large
   age gap and glasses or a beard.
2. For each of fam-002, 006, 013, 016 and 018, generate with
   `GROUP_PROMPT_VERSION=v4` and with v5, using the same layout, ratio and
   model. Use a preview deployment, not production.
3. Score each image blind (randomised order):
   - identity likeness per person;
   - head-to-body proportion;
   - placement correctness;
   - wardrobe compliance;
   - scene/lens fidelity;
   - artefacts.
4. Switch production only if v5 is at least as good on identity and
   proportion. Prompt length alone is not a reason to switch.
