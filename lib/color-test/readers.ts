// The reading methods being compared. This file never sees the expected colors.

import { gridOffsets, refineCorners } from "../vision/align";
import { nearestOf, toLab } from "../vision/color";
import type { Pixels } from "../vision/layout";
import { homography, sampleChart, UNIT_CORNERS, type Corners, type Samples } from "../vision/sampling";
import { PALETTES, type ChartSize, type PaletteSize } from "./chart";
import { correctBleed, correctLighting } from "./improve";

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
