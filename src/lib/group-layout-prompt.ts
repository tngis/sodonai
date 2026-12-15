// Group-layout prompt entry point: picks the builder version.
//   v2 — group-layout-prompt-v2.ts (docs/family-presets-fix.md), the default.
//   v1 — group-layout-prompt-v1.ts, the previous builder, kept as it was.
// Roll back without a code change: set GROUP_PROMPT_VERSION=v1 and redeploy.
import "server-only";

import { buildGroupGeneration as buildV1 } from "@/lib/group-layout-prompt-v1";
import { buildGroupGeneration as buildV2 } from "@/lib/group-layout-prompt-v2";

export type GroupPromptVersion = "v1" | "v2";

export function groupPromptVersion(): GroupPromptVersion {
  return process.env.GROUP_PROMPT_VERSION?.trim().toLowerCase() === "v1" ? "v1" : "v2";
}

export function buildGroupGeneration(
  input: Parameters<typeof buildV2>[0],
  version: GroupPromptVersion = groupPromptVersion(),
): { imageUrls: string[]; prompt: string } {
  return version === "v1" ? buildV1(input) : buildV2(input);
}
