-- ============================================================
-- 0029_family_scene_prompt
-- fam-001 now uses the group-layout flow: who sits / stands, identity and
-- proportions are generated from the user's layout (src/lib/group-layout-prompt.ts).
-- The preset's internal_prompt becomes the SCENE only — environment, light and
-- camera, with no poses — so it no longer contradicts the layout.
--
-- It also pins fam-001 to OpenAI's gpt-image-2.6-sunburst (ai_model is routed to
-- that model by src/lib/ai/generate.ts ADAPTERS).
--
-- Apply together with the deploy that ships the group-layout code: the old code
-- sends internal_prompt alone (losing the people/identity instructions) and
-- doesn't know the new ai_model id (it would fall through to the gateway).
--
-- NOTE: the internal_prompt update below was already applied by hand to
-- production on 2026-11-24 (re-running it is a no-op). The ai_model update
-- was NOT — it still ships with the deploy.
--
-- Rollback (previous values):
--   update public.presets set ai_model = 'chatgpt-2-image', internal_prompt = 'People are sitting together on a sofa, gentle morning sunlight shining through curtains, modern apartment interior, natural colors, nostalgic yet vibrant look. Preserve each person’s natural identity, face, proportions, and unique details exactly as they appear; adjust their body size naturally and well. Make the sofa appear straight, as if photographed directly from the front. Adjust the camera angle slightly higher (from above waist level).' where id = 'fam-001';
--   update public.presets set ai_model = 'chatgpt-2-image' where category_id = 'cat-family';
-- ============================================================

update public.presets
set internal_prompt = 'Photograph the sofa straight on with a level camera. Set the portrait in a modern apartment with soft daylight through curtains. Let the room feel warm through its furnishings while keeping the light on skin neutral.'
where id = 'fam-001';

-- All family presets move together: fam-002 … fam-021 (0031) are activated on
-- fam-001's live model until this deploy (scripts/upload-preset-example.mjs).
update public.presets
set ai_model = 'gpt-image-2.6-sunburst'
where category_id = 'cat-family';
