-- ============================================================
-- 0030_preset_group_scene
-- Group-layout (family) presets: what the generated layout text calls the seat
-- and the shared light, so it matches the preset's scene (internal_prompt).
-- Read server-side only by src/lib/presets-server.ts → src/lib/group-layout-prompt.ts.
--
--   group_seat  — "sofa", "painted wooden bench", "picnic blanket"…
--                 null = name no furniture ("seated side by side",
--                 "standing behind the seated row").
--   group_light — "soft light from the crown"… ("Light everyone with the same …")
--                 'window' keeps the original "from the same window" wording;
--                 null = "Light everyone the same way".
--
-- Additive and nullable: code that doesn't know these columns is unaffected,
-- so this can be applied before the deploy. Not exposed via presets_public.
--
-- NOTE: already applied to production on 2026-11-28 (re-running is a no-op:
-- `if not exists` + the same fam-001 values).
--
-- Rollback:
--   alter table public.presets drop column group_seat, drop column group_light;
-- ============================================================

alter table public.presets
  add column if not exists group_seat text
    check (group_seat is null or char_length(group_seat) between 1 and 80),
  add column if not exists group_light text
    check (group_light is null or char_length(group_light) between 1 and 80);

-- fam-001 keeps exactly its current sofa + window wording.
update public.presets
set group_seat = 'sofa', group_light = 'window'
where id = 'fam-001';
