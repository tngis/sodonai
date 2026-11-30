// Physical-print catalog — frame designs and print sizes.
// Kept in code (not the DB) by product decision; swap to DB later via the same shape.
// Price is always recomputed server-side from these values — never trust the client.

/** How a frame is drawn in the live preview (see components/print/framed-preview). */
export interface FrameLook {
  material: "none" | "wood" | "metal" | "painted";
  /** Face width of the moulding, in cm (real frames keep this fixed per size). */
  profileCm: number;
  /** Base colour plus a lighter/darker tone of the material. */
  base: string;
  light: string;
  dark: string;
  /** Passe-partout (mat) width as a fraction of the print's short edge. */
  matRatio?: number;
  /** Float / shadow-box gap between moulding and print, in cm. */
  floatCm?: number;
  /** Backing board colour visible in the float gap. */
  backing?: string;
}

export interface FrameDesign {
  id: string;
  name_mn: string;
  name_en: string;
  look: FrameLook;
  surcharge_mnt: number;
  /** Kept only so existing orders still resolve; not offered for new orders. */
  retired?: boolean;
}

export interface PrintSize {
  id: string;
  label: string;       // "20×30 см" — portrait form; shown rotated for landscape images
  w_cm: number;        // short edge
  h_cm: number;        // long edge
  ratio: string;       // "2:3" — the aspect family
  base_mnt: number;
}

const NO_LOOK: FrameLook = {
  material: "none",
  profileCm: 0,
  base: "transparent",
  light: "transparent",
  dark: "transparent",
};

// Current (2025–26) frame trends: natural light oak (Japandi/Scandi), warm
// walnut, thin black gallery metal, white gallery frame with a wide mat,
// slim brushed brass, and the float (shadow-box) mount.
const ACTIVE_FRAMES: FrameDesign[] = [
  {
    id: "none",
    name_mn: "Жаазгүй",
    name_en: "No frame",
    look: NO_LOOK,
    surcharge_mnt: 0,
  },
  {
    id: "oak",
    name_mn: "Цайвар царс",
    name_en: "Natural oak",
    look: { material: "wood", profileCm: 2.2, base: "#c9a57a", light: "#e2c49c", dark: "#a88457" },
    surcharge_mnt: 15000,
  },
  {
    id: "walnut",
    name_mn: "Хушга мод",
    name_en: "Walnut",
    look: { material: "wood", profileCm: 2.5, base: "#5b3a24", light: "#7a5136", dark: "#3d2516" },
    surcharge_mnt: 20000,
  },
  {
    id: "black-slim",
    name_mn: "Нарийн хар металл",
    name_en: "Slim black metal",
    look: { material: "metal", profileCm: 1.1, base: "#1c1c1e", light: "#4a4a4e", dark: "#0a0a0b" },
    surcharge_mnt: 12000,
  },
  {
    id: "gallery-white",
    name_mn: "Цагаан галерей",
    name_en: "White gallery",
    look: {
      material: "painted",
      profileCm: 2,
      base: "#f4f3ef",
      light: "#ffffff",
      dark: "#d9d6cf",
      matRatio: 0.2,
    },
    surcharge_mnt: 18000,
  },
  {
    id: "brass",
    name_mn: "Гуулин металл",
    name_en: "Brushed brass",
    look: { material: "metal", profileCm: 1, base: "#b8955a", light: "#e6cf98", dark: "#8a6a35" },
    surcharge_mnt: 22000,
  },
  {
    id: "float-oak",
    name_mn: "Хөвөгч царс",
    name_en: "Floating oak",
    look: {
      material: "wood",
      profileCm: 1.8,
      base: "#c9a57a",
      light: "#e2c49c",
      dark: "#a88457",
      floatCm: 1.4,
      backing: "#ebe6dc",
    },
    surcharge_mnt: 26000,
  },
];

// Previous collection — retired, kept so existing orders keep their names/prices.
const RETIRED_FRAMES: FrameDesign[] = [
  {
    id: "black",
    name_mn: "Хар орчин үеийн",
    name_en: "Modern black",
    look: { material: "painted", profileCm: 2, base: "#1a1a1a", light: "#3a3a3a", dark: "#0d0d0d" },
    surcharge_mnt: 12000,
    retired: true,
  },
  {
    id: "white",
    name_mn: "Цагаан",
    name_en: "White",
    look: { material: "painted", profileCm: 2, base: "#f5f5f5", light: "#ffffff", dark: "#dcdcdc" },
    surcharge_mnt: 12000,
    retired: true,
  },
  {
    id: "wood",
    name_mn: "Сонгодог мод",
    name_en: "Classic wood",
    look: { material: "wood", profileCm: 2.5, base: "#8a5a2b", light: "#b07d4a", dark: "#6e4420" },
    surcharge_mnt: 18000,
    retired: true,
  },
  {
    id: "gold",
    name_mn: "Алтлаг",
    name_en: "Gold",
    look: { material: "metal", profileCm: 2.5, base: "#caa24a", light: "#f0d98c", dark: "#a9842f" },
    surcharge_mnt: 25000,
    retired: true,
  },
];

/** Frames offered for new orders. */
export const FRAMES: FrameDesign[] = ACTIVE_FRAMES;
/** Every frame an order may reference (admin filters, order history). */
export const ALL_FRAMES: FrameDesign[] = [...ACTIVE_FRAMES, ...RETIRED_FRAMES];

// Grouped by aspect family so the print page can suggest sizes that fit the
// image without cropping. Existing ids/prices are unchanged.
export const SIZES: PrintSize[] = [
  // 2:3 — GPT Image portrait/landscape outputs
  { id: "10x15", label: "10×15 см", w_cm: 10, h_cm: 15, ratio: "2:3", base_mnt: 9000 },
  { id: "20x30", label: "20×30 см", w_cm: 20, h_cm: 30, ratio: "2:3", base_mnt: 22000 },
  { id: "40x60", label: "40×60 см", w_cm: 40, h_cm: 60, ratio: "2:3", base_mnt: 52000 },
  // 1:1
  { id: "15x15", label: "15×15 см", w_cm: 15, h_cm: 15, ratio: "1:1", base_mnt: 10000 },
  { id: "20x20", label: "20×20 см", w_cm: 20, h_cm: 20, ratio: "1:1", base_mnt: 15000 },
  { id: "30x30", label: "30×30 см", w_cm: 30, h_cm: 30, ratio: "1:1", base_mnt: 26000 },
  { id: "40x40", label: "40×40 см", w_cm: 40, h_cm: 40, ratio: "1:1", base_mnt: 40000 },
  // 3:4
  { id: "15x20", label: "15×20 см", w_cm: 15, h_cm: 20, ratio: "3:4", base_mnt: 12000 },
  { id: "30x40", label: "30×40 см", w_cm: 30, h_cm: 40, ratio: "3:4", base_mnt: 35000 },
  { id: "45x60", label: "45×60 см", w_cm: 45, h_cm: 60, ratio: "3:4", base_mnt: 58000 },
  // 4:5
  { id: "20x25", label: "20×25 см", w_cm: 20, h_cm: 25, ratio: "4:5", base_mnt: 18000 },
  { id: "40x50", label: "40×50 см", w_cm: 40, h_cm: 50, ratio: "4:5", base_mnt: 45000 },
  // 5:7
  { id: "15x21", label: "15×21 см", w_cm: 15, h_cm: 21, ratio: "5:7", base_mnt: 14000 },
  // 9:16
  { id: "18x32", label: "18×32 см", w_cm: 18, h_cm: 32, ratio: "9:16", base_mnt: 20000 },
  { id: "27x48", label: "27×48 см", w_cm: 27, h_cm: 48, ratio: "9:16", base_mnt: 42000 },
];

export const DEFAULT_FRAME_ID = FRAMES[0].id;
export const DEFAULT_SIZE_ID = "20x30";

export function findFrame(id: string): FrameDesign | undefined {
  return ALL_FRAMES.find((f) => f.id === id);
}

export function findSize(id: string): PrintSize | undefined {
  return SIZES.find((s) => s.id === id);
}

/**
 * Sizes whose aspect family is closest to the image's aspect (width / height),
 * so the whole image prints without cropping. Orientation doesn't matter here:
 * a 3:2 landscape image gets the 2:3 family, printed rotated.
 */
export function sizesForAspect(aspect: number): PrintSize[] {
  const target = Math.log(Math.min(aspect, 1 / aspect)); // ≤ 0, portrait form
  const dist = (s: PrintSize) => Math.abs(Math.log(s.w_cm / s.h_cm) - target);
  const best = Math.min(...SIZES.map(dist));
  return SIZES.filter((s) => dist(s) - best < 0.01);
}

/** Paper dimensions in the image's orientation (landscape images swap w/h). */
export function orientedDims(size: PrintSize, aspect: number): { w: number; h: number } {
  return aspect > 1 ? { w: size.h_cm, h: size.w_cm } : { w: size.w_cm, h: size.h_cm };
}

/** "20×30 см", or "30×20 см" for a landscape image. */
export function orientedLabel(size: PrintSize, aspect: number): string {
  const { w, h } = orientedDims(size, aspect);
  return `${w}×${h} см`;
}

// Total price = size base + frame surcharge. Throws on unknown ids so callers
// (especially the server action) fail loudly rather than charging a wrong amount.
export function priceFor(sizeId: string, frameId: string): number {
  const size = findSize(sizeId);
  const frame = findFrame(frameId);
  if (!size) throw new Error(`Тодорхойгүй хэмжээ: ${sizeId}`);
  if (!frame) throw new Error(`Тодорхойгүй жааз: ${frameId}`);
  return size.base_mnt + frame.surcharge_mnt;
}
