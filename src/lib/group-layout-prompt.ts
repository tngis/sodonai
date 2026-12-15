// Group-layout prompt entry point: picks the builder version.
//   v4 — group-layout-prompt-v4.ts, the default: v3 + head-to-body
//        proportion correction (docs/family-presets-fix-v3.md).
//   v3 — group-layout-prompt-v3.ts (docs/family-presets-fix-v2.md):
//        wardrobe from presets.group_wardrobe, anatomy and framing sections.
//   v2 — group-layout-prompt-v2.ts (docs/family-presets-fix.md).
//   v1 — group-layout-prompt-v1.ts, the original builder.
// Older versions ignore groupScene.wardrobe. Roll back without a code change:
// set GROUP_PROMPT_VERSION=v3 (or v2, v1) and redeploy.
import "server-only";

import { buildGroupGeneration as buildV1 } from "@/lib/group-layout-prompt-v1";
import { buildGroupGeneration as buildV2 } from "@/lib/group-layout-prompt-v2";
import { buildGroupGeneration as buildV3 } from "@/lib/group-layout-prompt-v3";
import { buildGroupGeneration as buildV4 } from "@/lib/group-layout-prompt-v4";

export type GroupPromptVersion = "v1" | "v2" | "v3" | "v4";

const BUILDERS = { v1: buildV1, v2: buildV2, v3: buildV3, v4: buildV4 } as const;

export function groupPromptVersion(): GroupPromptVersion {
  const v = process.env.GROUP_PROMPT_VERSION?.trim().toLowerCase();
  return v === "v1" || v === "v2" || v === "v3" ? v : "v4";
}

export function buildGroupGeneration(
  input: Parameters<typeof buildV4>[0],
  version: GroupPromptVersion = groupPromptVersion(),
): { imageUrls: string[]; prompt: string } {
  return BUILDERS[version](input);
}
