// Test chart: layout, content and rendering.
// Chart coordinates: the four marker centers are the corners of the unit square.

import { PALETTE, PALETTE_8 } from "../color-qr/palette";
import { renderLayout, type Pixels } from "../vision/layout";

export const CHART_SIZES = [25, 33, 41, 57, 97] as const;
export type ChartSize = (typeof CHART_SIZES)[number];

export const PALETTE_SIZES = [16, 8] as const;
export type PaletteSize = (typeof PALETTE_SIZES)[number];

interface ChartPalette {
  colors: readonly (readonly [number, number, number])[];
  names: readonly string[];
}

/** 16 colors: format version 1's table. 8 colors: the table of versions 2 to 4. White is first, black last. */
export const PALETTES: Record<PaletteSize, ChartPalette> = {
  16: {
    colors: PALETTE,
    names: [
      "white", "olive", "cyan", "green", "pink", "orange", "gray", "maroon",
      "violet", "yellow", "blue", "lime", "magenta", "red", "azure", "black",
    ],
  },
  8: {
    colors: PALETTE_8,
    names: ["white", "yellow", "cyan", "lime", "magenta", "red", "blue", "black"],
  },
};

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Color index of every square, row by row. Depends only on the size and palette. */
export function chartCells(size: ChartSize, colors: PaletteSize = 16): number[] {
  const cells = Array.from({ length: size * size }, (_, i) => i % colors);
  // The 16-color seed is the size alone, so that earlier photos stay usable.
  const random = mulberry32(colors === 16 ? size : size + 1000);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

export function renderChart(size: ChartSize, colors: PaletteSize = 16, cells = chartCells(size, colors)): Pixels {
  return renderLayout(PALETTES[colors].colors, size, cells);
}
