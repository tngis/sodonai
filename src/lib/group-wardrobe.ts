// Group-layout (family) wardrobe policy: presets.group_wardrobe (jsonb,
// migration 0035). The references decide WHO a person is; this decides how
// they are dressed in the generated portrait. Shared by the admin form
// (client) and the server (prompt builder), so no server-only imports here.

export type WardrobeMode = "replace" | "adaptive" | "preserve";

export const WARDROBE_MODES: readonly WardrobeMode[] = ["replace", "adaptive", "preserve"];

export const WARDROBE_MODE_LABELS: Record<WardrobeMode, string> = {
  replace: "Бүх хувцсыг солих",
  adaptive: "Тохирохгүй хувцсыг солих",
  preserve: "Анхны хувцсыг хадгалах",
};

// Type alias (not interface) so it stays assignable to Supabase `Json`.
export type GroupWardrobe = {
  mode: WardrobeMode;
  /** One line: the level of formality and style ("Refined semi-formal …"). */
  dressCode?: string;
  /** Free-text styling direction: garments, fabrics, what to avoid. */
  direction?: string;
  /** Colors to coordinate from (not all of them must be used). */
  palette?: string[];
  /** Garments/accessories that must not appear. */
  exclude?: string[];
};

/** Fallback when a preset has no configuration (NULL or column absent). */
export const DEFAULT_WARDROBE: GroupWardrobe = { mode: "adaptive" };

export const WARDROBE_LIMITS = {
  dressCode: 300,
  direction: 2000,
  palette: 16,
  exclude: 32,
  paletteItem: 100,
  excludeItem: 150,
} as const;

const isMode = (v: unknown): v is WardrobeMode =>
  typeof v === "string" && (WARDROBE_MODES as readonly string[]).includes(v);

/** Collapse runs of whitespace and trim. */
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

function cleanText(v: unknown, max: number, label: string): string | undefined {
  if (v == null) return undefined;
  if (typeof v !== "string") throw new Error(`${label} текст байх ёстой.`);
  const t = tidy(v);
  if (!t) return undefined;
  if (t.length > max) throw new Error(`${label} ${max} тэмдэгтээс урт байж болохгүй.`);
  return t;
}

function cleanList(
  v: unknown,
  maxItems: number,
  maxItem: number,
  label: string,
): string[] | undefined {
  if (v == null) return undefined;
  if (!Array.isArray(v)) throw new Error(`${label} жагсаалт байх ёстой.`);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of v) {
    if (typeof item !== "string") throw new Error(`${label}: зөвхөн текст оруулна.`);
    const t = tidy(item);
    if (!t) continue;
    if (t.length > maxItem) {
      throw new Error(`${label}: нэг утга ${maxItem} тэмдэгтээс урт байж болохгүй.`);
    }
    const key = t.toLowerCase();
    if (seen.has(key)) continue; // dedupe, case-insensitively
    seen.add(key);
    out.push(t);
  }
  if (out.length > maxItems) throw new Error(`${label} ${maxItems}-аас олон байж болохгүй.`);
  return out.length ? out : undefined;
}

/**
 * Validate and normalize a wardrobe configuration. null/undefined → null
 * (no configuration). Throws a Mongolian message on anything malformed —
 * use it for admin writes; at generation time use parseGroupWardrobe.
 */
export function normalizeGroupWardrobe(raw: unknown): GroupWardrobe | null {
  if (raw == null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Хувцаслалтын тохиргоо буруу байна.");
  }
  const r = raw as Record<string, unknown>;
  if (!isMode(r.mode)) throw new Error("Хувцаслалтын горим буруу байна.");
  const w: GroupWardrobe = { mode: r.mode };
  const dressCode = cleanText(r.dressCode, WARDROBE_LIMITS.dressCode, "Хувцаслалтын хэв маяг");
  const direction = cleanText(r.direction, WARDROBE_LIMITS.direction, "Хувцаслалтын заавар");
  const palette = cleanList(
    r.palette,
    WARDROBE_LIMITS.palette,
    WARDROBE_LIMITS.paletteItem,
    "Өнгөний зохицол",
  );
  const exclude = cleanList(
    r.exclude,
    WARDROBE_LIMITS.exclude,
    WARDROBE_LIMITS.excludeItem,
    "Хасах хувцас",
  );
  if (dressCode) w.dressCode = dressCode;
  if (direction) w.direction = direction;
  if (palette) w.palette = palette;
  if (exclude) w.exclude = exclude;
  return w;
}

/**
 * Generation-time read of a stored value: never throws. Malformed data is
 * reported through `warning` (no raw value in it) and treated as missing, so
 * the prompt falls back to DEFAULT_WARDROBE instead of interpolating it.
 */
export function parseGroupWardrobe(raw: unknown): {
  wardrobe: GroupWardrobe | null;
  warning?: string;
} {
  try {
    return { wardrobe: normalizeGroupWardrobe(raw) };
  } catch (e) {
    return {
      wardrobe: null,
      warning: e instanceof Error ? e.message : "invalid group_wardrobe",
    };
  }
}
