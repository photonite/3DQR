// Test chart: layout, content and rendering.
// Chart coordinates: the four marker centers are the corners of the unit square.

import { PALETTE } from "../color-qr/palette";

export type Rgb = [number, number, number];

export const CHART_SIZES = [25, 33, 41, 57, 97] as const;
export type ChartSize = (typeof CHART_SIZES)[number];

export const PALETTE_SIZES = [16, 8] as const;
export type PaletteSize = (typeof PALETTE_SIZES)[number];

interface ChartPalette {
  colors: readonly (readonly [number, number, number])[];
  names: readonly string[];
}

/** 16 colors: the codec's table. 8 colors: the corners of the RGB cube. White is first, black last. */
export const PALETTES: Record<PaletteSize, ChartPalette> = {
  16: {
    colors: PALETTE,
    names: [
      "white", "olive", "cyan", "green", "pink", "orange", "gray", "maroon",
      "violet", "yellow", "blue", "lime", "magenta", "red", "azure", "black",
    ],
  },
  8: {
    colors: [
      [255, 255, 255], [255, 255, 0], [0, 255, 255], [0, 255, 0],
      [255, 0, 255], [255, 0, 0], [0, 0, 255], [0, 0, 0],
    ],
    names: ["white", "yellow", "cyan", "lime", "magenta", "red", "blue", "black"],
  },
};

export const MARKER = 0.04;
export const GRID = { x: 0.07, y: 0.11, side: 0.86 };
export const STRIP = { x: 0.08, y: 0.03, width: 0.84, height: 0.06 };

/** Pixels between marker centers, and around them, in the rendered chart. */
export const UNIT_PIXELS = 1000;
export const MARGIN_PIXELS = 40;

export interface Point {
  x: number;
  y: number;
}

export interface Pixels {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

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

/** Color index at a chart position, or undefined for the white background. */
function colorAt(cells: number[], size: ChartSize, colors: PaletteSize, u: number, v: number): number | undefined {
  for (const cx of [0, 1]) {
    for (const cy of [0, 1]) {
      if (Math.abs(u - cx) <= MARKER / 2 && Math.abs(v - cy) <= MARKER / 2) return colors - 1;
    }
  }
  if (u >= STRIP.x && u < STRIP.x + STRIP.width && v >= STRIP.y && v < STRIP.y + STRIP.height) {
    return Math.floor(((u - STRIP.x) / STRIP.width) * colors);
  }
  const col = Math.floor(((u - GRID.x) / GRID.side) * size);
  const row = Math.floor(((v - GRID.y) / GRID.side) * size);
  if (col >= 0 && col < size && row >= 0 && row < size) return cells[row * size + col];
  return undefined;
}

export function renderChart(size: ChartSize, colors: PaletteSize = 16, cells = chartCells(size, colors)): Pixels {
  const palette = PALETTES[colors].colors;
  const width = UNIT_PIXELS + 2 * MARGIN_PIXELS;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      // Pixel centers, so every pixel is exactly one table color.
      const color = colorAt(
        cells,
        size,
        colors,
        (x + 0.5 - MARGIN_PIXELS) / UNIT_PIXELS,
        (y + 0.5 - MARGIN_PIXELS) / UNIT_PIXELS,
      );
      if (color !== undefined) data.set(palette[color], (y * width + x) * 4);
    }
  }
  return { data, width, height: width };
}
