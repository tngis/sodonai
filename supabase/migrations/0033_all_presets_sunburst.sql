-- ============================================================
-- 0033_all_presets_sunburst
-- Every preset generates with OpenAI's gpt-image-2.6-sunburst (routed by
-- src/lib/ai/generate.ts ADAPTERS), not only the family presets (0029).
--
-- Needs the deploy that ships the gpt-image-2.6-sunburst adapter (PR #28):
-- older code doesn't know the id and would fall through to the gateway.
--
-- NOTE: applied to production on 2026-12-15 (170 presets were on
-- chatgpt-2-image). Re-running is a no-op.
--
-- Rollback (every preset was on chatgpt-2-image before this and 0029):
--   update public.presets set ai_model = 'chatgpt-2-image'
--   where ai_model = 'gpt-image-2.6-sunburst';
-- ============================================================

update public.presets
set ai_model = 'gpt-image-2.6-sunburst'
where ai_model = 'chatgpt-2-image';
