import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GroupScene } from "@/lib/group-layout";
import { parseGroupWardrobe } from "@/lib/group-wardrobe";

export interface PresetModelConfig {
  /** System-level instruction for the AI backend — never shown to the user. */
  prompt: string;
  /** Which model to run for this preset. Configured at data-entry, not by the user. */
  model: string;
  /** Group-layout prompt settings: seat (group_seat) + wardrobe (group_wardrobe). */
  groupScene: GroupScene | null;
}

// Fallback when a preset has no ai_model set yet.
const DEFAULT_MODEL = process.env.AI_DEFAULT_MODEL ?? "default";

// Server-only: reads the model internals (prompt + model) for a preset.
// Uses the admin client so it can read internal_prompt, which RLS/the public view hide.
export async function getPresetModelConfig(presetId: string): Promise<PresetModelConfig> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("presets")
    // "*" (not a column list) so this keeps working before migration 0030
    // adds group_seat — a missing column would fail the query.
    .select("*")
    .eq("id", presetId)
    .single();

  // group_wardrobe (0035) is optional the same way: absent, NULL or malformed
  // → the builder's adaptive fallback. Malformed data is never put in a prompt.
  const raw: unknown = data && "group_wardrobe" in data ? data.group_wardrobe : null;
  const { wardrobe, warning } = parseGroupWardrobe(raw);
  if (warning) {
    console.warn(JSON.stringify({ event: "preset.group_wardrobe_invalid", presetId, warning }));
  }

  return {
    prompt: data?.internal_prompt ?? "",
    model: data?.ai_model ?? DEFAULT_MODEL,
    // Columns absent (0030 not applied yet) → null → original sofa wording.
    groupScene:
      data && "group_seat" in data
        ? { seat: data.group_seat ?? null, wardrobe }
        : null,
  };
}

export interface PresetPricing {
  /** The preset's full price in ₮. */
  priceMnt: number;
  /** Public-sharing discount as a whole percent (0–100). */
  discountPct: number;
}

// Server-only: reads the preset's pricing authoritatively (not trusting any
// client-supplied amount) so the public-sharing discount can be computed and
// snapshotted onto the generation. See computeShareDiscount in @/lib/pricing.
export async function getPresetPricing(presetId: string): Promise<PresetPricing> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("presets")
    .select("price_mnt, public_discount_pct")
    .eq("id", presetId)
    .single();

  return {
    priceMnt: data?.price_mnt ?? 0,
    discountPct: data?.public_discount_pct ?? 0,
  };
}
