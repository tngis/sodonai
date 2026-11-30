"use client";

import type { CSSProperties } from "react";
import type { FrameDesign, FrameLook } from "@/lib/print-catalog";

// Realistic framed-print renderer. The moulding is four mitred strips
// (clip-path trapezoids) so the corners meet at 45° like a real frame; each
// strip gets the material texture, a profile gradient across its width and
// per-side lighting (light from the top-left). Inside: optional float gap or
// passe-partout with a bevelled window, then the print itself — always shown
// whole (object-contain), never cropped.

type Side = "top" | "right" | "bottom" | "left";

// Procedural texture as an SVG data URI (feTurbulence noise, tinted dark).
function noise(size: number, freq: number, octaves: number, alpha: number): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>` +
    `<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' stitchTiles='stitch'/>` +
    `<feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.32  0 0 0 0 0.28  ${alpha} 0 0 0 0'/></filter>` +
    `<rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Classic white vertical-stripe wallpaper, one 64px repeat: a wide satin band
// (a soft sheen across it), an embossed edge on both sides (shade line + light
// line, so the ridge reads as pressed into the paper), and a matte band of
// fine pinstripes. Vertical only — horizontal lines would read as a grid.
function stripePattern(): string {
  const emboss = (x: number) =>
    `<rect x='${x}' width='1' height='8' fill='rgba(80,80,80,0.07)'/>` +
    `<rect x='${x + 1}' width='1' height='8' fill='rgba(255,255,255,0.9)'/>`;
  const pins = [33, 37, 41, 45, 49, 53, 57]
    .map((x) => `<rect x='${x}' width='0.6' height='8' fill='rgba(90,90,90,0.045)'/>`)
    .join("");
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='8'>` +
    `<defs><linearGradient id='s'><stop offset='0' stop-color='#fff' stop-opacity='0'/>` +
    `<stop offset='0.45' stop-color='#fff' stop-opacity='0.85'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs>` +
    `<rect x='2' width='26' height='8' fill='url(#s)'/>` +
    emboss(0) +
    emboss(29) +
    pins +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Bright white striped wallpaper behind the frame (same in light and dark mode
 * — it is a "real wall", not UI chrome): embossed vertical stripes on paper
 * with a very fine grain, lit from the upper left (matching the frame
 * lighting) and falling off gently toward the corners.
 */
export const WALLPAPER_STYLE: CSSProperties = {
  backgroundColor: "#fafaf8",
  backgroundImage: [
    // Window light from the upper left, gentle fall-off toward the edges.
    "radial-gradient(ellipse 120% 100% at 28% 0%, rgba(255,255,255,0.6), rgba(255,255,255,0) 62%)",
    "radial-gradient(ellipse 90% 80% at 50% 45%, rgba(0,0,0,0) 60%, rgba(40,40,40,0.06) 100%)",
    // Paper grain, kept faint so the white stays white.
    noise(180, 0.85, 3, 0.05),
    noise(420, 0.012, 2, 0.025),
    stripePattern(),
  ].join(", "),
  backgroundPosition: "0 0, 0 0, 0 0, 0 0, center top",
};

// Direction ACROSS the moulding (outer edge → inner edge) and ALONG it.
const ACROSS: Record<Side, string> = { top: "180deg", bottom: "0deg", left: "90deg", right: "270deg" };
const ALONG: Record<Side, string> = { top: "90deg", bottom: "90deg", left: "180deg", right: "180deg" };
// Light from the top-left. A frame's face is vertical on the wall, so the
// sides differ only gently — just enough to read the mitred corners.
const SIDE_LIGHT: Record<Side, string> = {
  top: "rgba(255,255,255,0.12)",
  left: "rgba(255,255,255,0.06)",
  right: "rgba(0,0,0,0.05)",
  bottom: "rgba(0,0,0,0.08)",
};

function sideBackground(look: FrameLook, side: Side): string {
  const across = ACROSS[side];
  const along = ALONG[side];
  const lighting = `linear-gradient(${SIDE_LIGHT[side]}, ${SIDE_LIGHT[side]})`;

  if (look.material === "wood") {
    return [
      lighting,
      // Moulding profile: rounded outer lip, flat face, shadowed rabbet edge.
      `linear-gradient(${across}, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 16%, rgba(0,0,0,0) 76%, rgba(0,0,0,0.18) 100%)`,
      // Grain lines running along the moulding — three layers with co-prime
      // periods so the pattern never visibly repeats.
      `repeating-linear-gradient(${across}, rgba(0,0,0,0.08) 0 1px, transparent 1px 3px)`,
      `repeating-linear-gradient(${across}, transparent 0 4px, rgba(255,255,255,0.06) 4px 5px, transparent 5px 7px)`,
      `repeating-linear-gradient(${across}, transparent 0 9px, rgba(0,0,0,0.06) 9px 11px, transparent 11px 13px)`,
      // Soft, irregular figure along the length (non-repeating, so no banding).
      `linear-gradient(${along}, rgba(0,0,0,0.05) 0%, rgba(255,255,255,0.05) 13%, rgba(0,0,0,0) 27%, rgba(0,0,0,0.06) 41%, rgba(255,255,255,0.04) 58%, rgba(0,0,0,0.03) 74%, rgba(255,255,255,0.05) 88%, rgba(0,0,0,0.05) 100%)`,
      `linear-gradient(${along}, ${look.light}, ${look.base} 45%, ${look.dark})`,
    ].join(", ");
  }

  if (look.material === "metal") {
    return [
      lighting,
      // Thin bright edge on the outer lip, dark inner return.
      `linear-gradient(${across}, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 22%, rgba(0,0,0,0) 74%, rgba(0,0,0,0.24) 100%)`,
      // Brushed finish.
      `repeating-linear-gradient(${across}, rgba(255,255,255,0.05) 0 1px, transparent 1px 2px)`,
      // Specular sheen sweeping along the length.
      `linear-gradient(${along}, ${look.dark} 0%, ${look.light} 30%, ${look.base} 52%, ${look.light} 78%, ${look.dark} 100%)`,
    ].join(", ");
  }

  // Painted (satin) wood.
  return [
    lighting,
    `linear-gradient(${across}, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 20%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.18) 100%)`,
    `linear-gradient(${along}, ${look.light}, ${look.base} 50%, ${look.dark})`,
  ].join(", ");
}

function sideStyle(side: Side, b: number): CSSProperties {
  const px = `${b}px`;
  switch (side) {
    case "top":
      return { top: 0, left: 0, width: "100%", height: px, clipPath: `polygon(0 0, 100% 0, calc(100% - ${px}) 100%, ${px} 100%)` };
    case "bottom":
      return { bottom: 0, left: 0, width: "100%", height: px, clipPath: `polygon(${px} 0, calc(100% - ${px}) 0, 100% 100%, 0 100%)` };
    case "left":
      return { top: 0, left: 0, width: px, height: "100%", clipPath: `polygon(0 0, 100% ${px}, 100% calc(100% - ${px}), 0 100%)` };
    case "right":
      return { top: 0, right: 0, width: px, height: "100%", clipPath: `polygon(0 ${px}, 100% 0, 100% 100%, 0 calc(100% - ${px}))` };
  }
}

/** Physical layout of a framed print, in cm. */
export function frameGeometry(look: FrameLook, paper: { w: number; h: number }) {
  const profile = look.profileCm;
  const mat = look.matRatio
    ? Math.min(8, Math.max(2, look.matRatio * Math.min(paper.w, paper.h)))
    : 0;
  const float = look.floatCm ?? 0;
  const inset = profile + mat + float;
  return { profile, mat, float, outerW: paper.w + 2 * inset, outerH: paper.h + 2 * inset };
}

/**
 * Draw `frame` around a print of `paper` cm at `pxPerCm`. The image fills the
 * paper with object-contain, so the whole image is always visible.
 */
export function FramedPrint({
  frame,
  paper,
  pxPerCm,
  imageUrl,
  className,
  fit = "contain",
}: {
  frame: FrameDesign;
  paper: { w: number; h: number };
  pxPerCm: number;
  imageUrl?: string | null;
  className?: string;
  /** "contain" (default) shows the whole image; "cover" fills the paper — only for swatches. */
  fit?: "contain" | "cover";
}) {
  const look = frame.look;
  const g = frameGeometry(look, paper);
  const b = g.profile * pxPerCm;
  const mat = g.mat * pxPerCm;
  const float = g.float * pxPerCm;
  const W = g.outerW * pxPerCm;
  const H = g.outerH * pxPerCm;
  const framed = look.material !== "none";
  // Shadows scale with the frame so small previews don't look smeared.
  const depth = Math.max(1, Math.min(W, H) / 120);

  const print = (
    <div className="relative h-full w-full overflow-hidden bg-white">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          className={`absolute inset-0 h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      )}
    </div>
  );

  if (!framed) {
    // Unframed photo print fixed flat to the wall. Paper sits almost against
    // the wall, so its shadow is tight; the bottom corners curl a little away
    // from it and cast slightly deeper shadows. A satin sheen and a fine
    // light/dark cut edge make it read as paper instead of a flat sticker.
    return (
      <div className={className} style={{ position: "relative", isolation: "isolate", width: W, height: H }}>
        {(["left", "right"] as const).map((s) => (
          <div
            key={s}
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              zIndex: -1,
              bottom: 2 * depth,
              [s]: 2 * depth,
              width: "45%",
              height: "25%",
              boxShadow: `0 ${6 * depth}px ${6 * depth}px rgba(0,0,0,0.22)`,
              transform: `rotate(${s === "left" ? -3 : 3}deg)`,
            }}
          />
        ))}
        <div
          className="relative h-full w-full"
          style={{ boxShadow: `0 ${1.5 * depth}px ${3 * depth}px rgba(0,0,0,0.16), 0 0 0 0.5px rgba(0,0,0,0.18)` }}
        >
          {print}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 32%, rgba(255,255,255,0) 52%, rgba(0,0,0,0.035) 100%)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.55), inset 1px 0 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.1), inset -1px 0 0 rgba(0,0,0,0.06)",
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: W,
        height: H,
        boxShadow: `0 ${8 * depth}px ${16 * depth}px -${6 * depth}px rgba(0,0,0,0.32), 0 ${2 * depth}px ${4 * depth}px rgba(0,0,0,0.16)`,
      }}
    >
      {/* Opening: backing / mat / print, sitting under the moulding's shadow */}
      <div
        className="absolute"
        style={{
          inset: b,
          background: look.backing ?? (mat ? "#f6f4ef" : "#fff"),
        }}
      >
        {mat > 0 && (
          // Subtle paper texture on the mat board.
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(rgba(0,0,0,0.012) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
              backgroundSize: "3px 3px, 5px 5px",
              backgroundPosition: "0 0, 1px 2px",
            }}
          />
        )}
        <div
          className="absolute"
          style={{
            inset: mat + float,
            // Float mount: the print lifts off the backing and casts a shadow.
            // Mat: a bevelled window — bright core on top/left, shade on bottom/right.
            boxShadow: float
              ? `0 ${2 * depth}px ${6 * depth}px rgba(0,0,0,0.35)`
              : mat
                ? `0 0 0 ${Math.max(1, 0.15 * pxPerCm)}px #fdfcf9, -1px -1px 0 ${Math.max(1, 0.15 * pxPerCm)}px rgba(255,255,255,0.9), 1px 1px 0 ${Math.max(1, 0.15 * pxPerCm)}px rgba(0,0,0,0.08)`
                : undefined,
          }}
        >
          {print}
          {mat > 0 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.25)" }}
            />
          )}
        </div>
        {/* Moulding shadow falling inward onto mat/print/backing */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: `inset 0 ${2.5 * depth}px ${5 * depth}px rgba(0,0,0,${float ? 0.4 : 0.3}), inset ${1.5 * depth}px 0 ${4 * depth}px rgba(0,0,0,0.18), inset -${depth}px 0 ${3 * depth}px rgba(0,0,0,0.1)`,
          }}
        />
        {/* Glass glare */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(118deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 28%, rgba(255,255,255,0) 42%, rgba(255,255,255,0) 78%, rgba(255,255,255,0.07) 100%)",
          }}
        />
      </div>

      {/* Mitred moulding */}
      {(["top", "right", "bottom", "left"] as Side[]).map((side) => (
        <div
          key={side}
          className="absolute"
          style={{ ...sideStyle(side, b), background: sideBackground(look, side) }}
        />
      ))}
    </div>
  );
}

/**
 * Close-up of a frame's top-left corner (moulding, mat, a slice of the print)
 * for the frame picker. Renders a large framed print and crops to the corner.
 */
export function FrameCorner({
  frame,
  imageUrl,
  size = 64,
}: {
  frame: FrameDesign;
  imageUrl?: string | null;
  size?: number;
}) {
  // Fixed scale so moulding widths compare honestly across frames.
  const pxPerCm = size / 9;
  const offset = Math.round(size * 0.18); // a sliver of wall outside the corner
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-md ring-1 ring-foreground/10"
      style={{ ...WALLPAPER_STYLE, width: size, height: size }}
      aria-hidden
    >
      <span className="absolute block" style={{ left: offset, top: offset }}>
        {/* Swatch only: fill the paper so the corner shows image, not letterbox. */}
        <FramedPrint frame={frame} paper={{ w: 30, h: 30 }} pxPerCm={pxPerCm} imageUrl={imageUrl} fit="cover" />
      </span>
    </span>
  );
}
