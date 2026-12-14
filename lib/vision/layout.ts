// The printed layout shared by test charts and color QR codes, and its rendering.
// Chart coordinates: the four marker centers are the corners of the unit square.

export type Rgb = [number, number, number];
export type PaletteColors = readonly (readonly [number, number, number])[];

export const MARKER = 0.04;
export const GRID = { x: 0.07, y: 0.11, side: 0.86 };
export const STRIP = { x: GRID.x, y: 0.03, width: GRID.side, height: 0.06 };

/** Default pixels between marker centers, and around them. */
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

/** Color index at a chart position, or undefined for the white background. */
function colorAt(
  cells: ArrayLike<number>,
  size: number,
  colors: number,
  u: number,
  v: number,
  markers = true,
): number | undefined {
  if (markers) {
    for (const cx of [0, 1]) {
      for (const cy of [0, 1]) {
        if (Math.abs(u - cx) <= MARKER / 2 && Math.abs(v - cy) <= MARKER / 2) return colors - 1;
      }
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

/**
 * Draws the markers, the color strip and a grid of `size` squares per side.
 * White must be the first color and black the last.
 * `unit` should be a multiple of 25, so that the margin is a whole number.
 */
export function renderLayout(palette: PaletteColors, size: number, cells: ArrayLike<number>, unit = UNIT_PIXELS): Pixels {
  const margin = (unit * MARGIN_PIXELS) / UNIT_PIXELS;
  const width = unit + 2 * margin;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      // Pixel centers, so every pixel is exactly one palette color.
      const color = colorAt(cells, size, palette.length, (x + 0.5 - margin) / unit, (y + 0.5 - margin) / unit);
      if (color !== undefined) data.set(palette[color], (y * width + x) * 4);
    }
  }
  return { data, width, height: width };
}

/** The part of the chart that a code image shows, in chart coordinates. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Draws only the part of the chart inside `box`, with the strip and the grid but no corner
 * markers. `unit` is the pixels per chart unit.
 */
export function renderBox(
  palette: PaletteColors,
  size: number,
  cells: ArrayLike<number>,
  box: Box,
  unit: number,
): Pixels {
  const width = Math.round((box.right - box.left) * unit);
  const height = Math.round((box.bottom - box.top) * unit);
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = box.left + (x + 0.5) / unit;
      const v = box.top + (y + 0.5) / unit;
      const color = colorAt(cells, size, palette.length, u, v, false);
      if (color !== undefined) data.set(palette[color], (y * width + x) * 4);
    }
  }
  return { data, width, height };
}
