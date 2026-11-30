-- ============================================================
-- 0030_preset_group_scene
-- Group-layout (family) presets: what the generated layout text calls the seat,
-- so it matches the preset's scene (internal_prompt).
-- Read server-side only by src/lib/presets-server.ts → src/lib/group-layout-prompt.ts.
--
--   group_seat — "sofa", "painted wooden bench", "picnic blanket"…
--                null = name no furniture ("seated side by side",
--                "standing behind the seated row").
--
-- Light is NOT a column: the scene (internal_prompt) alone describes it, and
-- the layout text says "the same light described in the scene".
--
-- Additive and nullable: code that doesn't know this column is unaffected,
-- so this can be applied before the deploy. Not exposed via presets_public.
--
-- NOTE: applied to production on 2026-11-28 together with a group_light
-- column, which was dropped again on 2026-11-30 (last statement below).
-- Re-running this file is a no-op.
--
-- Rollback:
--   alter table public.presets drop column group_seat;
-- ============================================================

alter table public.presets
  add column if not exists group_seat text
    check (group_seat is null or char_length(group_seat) between 1 and 80);

-- fam-001 keeps its sofa wording.
update public.presets
set group_seat = 'sofa'
where id = 'fam-001';

alter table public.presets drop column if exists group_light;
