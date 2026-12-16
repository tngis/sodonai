// Group-layout prompt entry point: picks the builder version.
//   v5 — group-layout-prompt-v5.ts, the default: subject-first rewrite with
//        an output-ratio line in the composition section.
//   v4 — group-layout-prompt-v4.ts: v3 + head-to-body proportion correction
//        (docs/family-presets-fix-v3.md).
//   v3 — group-layout-prompt-v3.ts (docs/family-presets-fix-v2.md):
//        wardrobe from presets.group_wardrobe, anatomy and framing sections.
//   v2 — group-layout-prompt-v2.ts (docs/family-presets-fix.md).
//   v1 — group-layout-prompt-v1.ts, the original builder.
// v1/v2 ignore groupScene.wardrobe; v1–v4 ignore outputRatio. Roll back
// without a code change: set GROUP_PROMPT_VERSION=v4 (or v3, v2, v1) and redeploy.
import "server-only";

import { buildGroupGeneration as buildV1 } from "@/lib/group-layout-prompt-v1";
import { buildGroupGeneration as buildV2 } from "@/lib/group-layout-prompt-v2";
import { buildGroupGeneration as buildV3 } from "@/lib/group-layout-prompt-v3";
import { buildGroupGeneration as buildV4 } from "@/lib/group-layout-prompt-v4";
import { buildGroupGeneration as buildV5 } from "@/lib/group-layout-prompt-v5";

export type GroupPromptVersion = "v1" | "v2" | "v3" | "v4" | "v5";

const BUILDERS = { v1: buildV1, v2: buildV2, v3: buildV3, v4: buildV4, v5: buildV5 } as const;

export function groupPromptVersion(): GroupPromptVersion {
  const v = process.env.GROUP_PROMPT_VERSION?.trim().toLowerCase();
  return v === "v1" || v === "v2" || v === "v3" || v === "v4" ? v : "v5";
}

/**
 * The output ratio as the prompt may state it: a positive "W:H" (spaces
 * trimmed), else null. Orders can carry "Original" or other non-ratio values;
 * those get no ratio line (the provider then uses size "auto") instead of
 * failing the generation.
 */
export function promptOutputRatio(ratio: string | null | undefined): string | null {
  const m = ratio?.trim().match(/^(\d+)\s*:\s*(\d+)$/);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  return w > 0 && h > 0 && Number.isSafeInteger(w) && Number.isSafeInteger(h) ? `${w}:${h}` : null;
}

export function buildGroupGeneration(
  input: Parameters<typeof buildV5>[0],
  version: GroupPromptVersion = groupPromptVersion(),
): { imageUrls: string[]; prompt: string } {
  return BUILDERS[version]({ ...input, outputRatio: promptOutputRatio(input.outputRatio) });
}
