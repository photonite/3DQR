// The reading methods being compared. This file never sees the expected colors.

import { PALETTES, type ChartSize, type PaletteSize, type Pixels, type Rgb } from "./chart";
import { correctBleed, correctLighting, gridOffsets, refineCorners } from "./improve";
import { homography, sampleChart, UNIT_CORNERS, type Corners, type Samples } from "./sampling";

export const METHODS = [
  { id: "table", name: "Fixed table" },
  { id: "strip", name: "Strip" },
  { id: "corners", name: "Corner refinement" },
  { id: "grid", name: "Grid adjustment" },
  { id: "small", name: "Smaller area" },
  { id: "bleed", name: "Bleed correction" },
  { id: "lab", name: "Perceptual distance" },
  { id: "lighting", name: "Lighting correction" },
  { id: "all", name: "All combined" },
] as const;
export type MethodId = (typeof METHODS)[number]["id"];

const SMALL = 0.3;

type Distance = (a: Rgb, b: Rgb) => number;

const rgbDistance: Distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function toLab([r, g, b]: Rgb): Rgb {
  const [R, G, B] = [r, g, b].map((value) => {
    const v = Math.min(1, Math.max(0, value / 255));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function nearestOf(references: readonly (readonly number[])[], color: Rgb, distance = rgbDistance): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < references.length; i++) {
    const d = distance(color, references[i] as Rgb);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  }
  return best;
}

const byRgb = ({ cells, strip }: Samples) => cells.map((cell) => nearestOf(strip, cell));

function byLab({ cells, strip }: Samples) {
  const references = strip.map(toLab);
  return cells.map((cell) => nearestOf(references, toLab(cell)));
}

/** What each method reads in every square, as palette indexes. */
export function readChart(image: Pixels, corners: Corners, size: ChartSize, colors: PaletteSize) {
  const map = homography(UNIT_CORNERS, corners);
  const base = sampleChart(image, map, size, colors);
  const refined = homography(UNIT_CORNERS, refineCorners(image, corners));
  const offsets = gridOffsets(image, map, size);

  // "All": every sampling improvement first, then the color corrections.
  const combinedSamples = sampleChart(image, refined, size, colors, {
    central: SMALL,
    offsets: gridOffsets(image, refined, size),
  });
  const combined = byLab(correctBleed(correctLighting(image, refined, combinedSamples, size), size));

  const reads: Record<MethodId, number[]> = {
    table: base.cells.map((cell) => nearestOf(PALETTES[colors].colors, cell)),
    strip: byRgb(base),
    corners: byRgb(sampleChart(image, refined, size, colors)),
    grid: byRgb(sampleChart(image, map, size, colors, { offsets })),
    small: byRgb(sampleChart(image, map, size, colors, { central: SMALL })),
    bleed: byRgb(correctBleed(base, size)),
    lab: byLab(base),
    lighting: byRgb(correctLighting(image, map, base, size)),
    all: combined,
  };
  return { reads, stripColors: base.strip };
}
