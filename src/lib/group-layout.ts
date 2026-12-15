// Group-photo layout: the user picks how many people (1–5), uploads one photo
// per person, then drags each person to where they should be in the final
// shot. Shared by the client (types/constants) and the server (parsing).
// The provider attachments + prompt are built server-side in
// group-layout-prompt.ts.

import type { GroupWardrobe } from "@/lib/group-wardrobe";

export const GROUP_LAYOUT_MAX_PEOPLE = 5;

/** Categories whose presets use the people-count + drag-to-place flow. */
const GROUP_LAYOUT_CATEGORIES = new Set(["cat-family"]);

export function isGroupLayoutCategory(categoryId: string | null | undefined): boolean {
  return !!categoryId && GROUP_LAYOUT_CATEGORIES.has(categoryId);
}

// Type aliases (not interfaces) so they stay assignable to Supabase `Json`.

/**
 * One person in the layout. `id` is stable for the person's lifetime in the
 * editor (dragging never re-binds a photo to someone else); `upload` is the
 * index of that person's photo in the order's uploadPaths (form field file_N).
 * x/y are normalised stage coords (0..1, origin top-left, viewer's view).
 */
export type GroupPerson = {
  id: string;
  upload: number;
  x: number;
  y: number;
};

export type GroupLayout = {
  people: GroupPerson[];
};

/** y above this line = back row (standing behind the sofa). */
export const GROUP_BACK_ROW_MAX_Y = 0.5;

/**
 * The preset's group settings for the layout prompt:
 * - seat (presets.group_seat): what the prompt calls the seat, so the layout
 *   text matches the scene — "sofa", "painted wooden bench", "picnic blanket";
 *   null = name no furniture. Light is not named here: the scene
 *   (internal_prompt) alone describes it.
 * - wardrobe (presets.group_wardrobe): how people are dressed; absent/null =
 *   the adaptive fallback (DEFAULT_WARDROBE).
 */
export type GroupScene = { seat: string | null; wardrobe?: GroupWardrobe | null };

export const GROUP_SCENE_TEXT_MAX = 80;

/** Trim a seat value; empty → null. Throws if too long (admin input). */
export function cleanGroupSceneText(v: string | null | undefined, label: string): string | null {
  const t = (v ?? "").trim();
  if (!t) return null;
  if (t.length > GROUP_SCENE_TEXT_MAX) {
    throw new Error(`${label} ${GROUP_SCENE_TEXT_MAX} тэмдэгтээс урт байж болохгүй.`);
  }
  return t;
}

export function defaultGroupPositions(count: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => ({
    x: (i + 1) / (count + 1),
    y: 0.7,
  }));
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

// Validate an untrusted layout from the form. Returns null when absent; throws
// (Mongolian message) when present but malformed or mismatched with the files:
// every upload must belong to exactly one person and every id must be unique.
export function parseGroupLayout(
  raw: FormDataEntryValue | null,
  fileCount: number,
): GroupLayout | null {
  if (raw == null || raw === "") return null;
  const bad = () => new Error("Байршлын мэдээлэл буруу байна.");
  if (typeof raw !== "string") throw bad();

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw bad();
  }

  const people = (data as { people?: unknown })?.people;
  if (
    !Array.isArray(people) ||
    people.length === 0 ||
    people.length > GROUP_LAYOUT_MAX_PEOPLE ||
    people.length !== fileCount
  ) {
    throw new Error("Хүний тоо оруулсан зурагтай таарахгүй байна.");
  }

  const ids = new Set<string>();
  const uploads = new Set<number>();
  const parsed = people.map((p) => {
    const { id, upload, x, y } = (p ?? {}) as Record<string, unknown>;
    const ux = Number(x);
    const uy = Number(y);
    if (
      typeof id !== "string" ||
      !ID_RE.test(id) ||
      ids.has(id) ||
      !Number.isInteger(upload) ||
      (upload as number) < 0 ||
      (upload as number) >= fileCount ||
      uploads.has(upload as number) ||
      !Number.isFinite(ux) ||
      !Number.isFinite(uy)
    ) {
      throw bad();
    }
    ids.add(id);
    uploads.add(upload as number);
    return { id, upload: upload as number, x: clamp01(ux), y: clamp01(uy) };
  });

  return { people: parsed };
}
