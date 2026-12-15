// Group-layout prompt entry point: picks the builder version.
//   v3 — group-layout-prompt-v3.ts (docs/family-presets-fix-v2.md), the default:
//        wardrobe from presets.group_wardrobe, anatomy and framing sections.
//   v2 — group-layout-prompt-v2.ts (docs/family-presets-fix.md).
//   v1 — group-layout-prompt-v1.ts, the original builder.
// Older versions ignore groupScene.wardrobe. Roll back without a code change:
// set GROUP_PROMPT_VERSION=v2 (or v1) and redeploy.
import "server-only";

import { buildGroupGeneration as buildV1 } from "@/lib/group-layout-prompt-v1";
import { buildGroupGeneration as buildV2 } from "@/lib/group-layout-prompt-v2";
import { buildGroupGeneration as buildV3 } from "@/lib/group-layout-prompt-v3";

export type GroupPromptVersion = "v1" | "v2" | "v3";

const BUILDERS = { v1: buildV1, v2: buildV2, v3: buildV3 } as const;

export function groupPromptVersion(): GroupPromptVersion {
  const v = process.env.GROUP_PROMPT_VERSION?.trim().toLowerCase();
  return v === "v1" || v === "v2" ? v : "v3";
}

export function buildGroupGeneration(
  input: Parameters<typeof buildV3>[0],
  version: GroupPromptVersion = groupPromptVersion(),
): { imageUrls: string[]; prompt: string } {
  return BUILDERS[version](input);
}
