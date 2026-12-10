// Four-point mapping from chart coordinates to photo pixels, and sampling.

import { GRID, STRIP, type Pixels, type Point, type Rgb } from "./layout";

/** Corners in the order top left, top right, bottom right, bottom left. */
export type Corners = readonly [Point, Point, Point, Point];

export type Mapping = (p: Point) => Point;

export const UNIT_CORNERS: Corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

/** The projective transform that takes each `from` point to its `to` point. */
export function homography(from: Corners, to: Corners): Mapping {
  const [a, b, c, d, e, f, g, h] = homographyCoefficients(from, to);
  return ({ x, y }) => {
    const w = g * x + h * y + 1;
    return { x: (a * x + b * y + c) / w, y: (d * x + e * y + f) / w };
  };
}

/** The eight numbers a to h of the mapping ((ax+by+c)/w, (dx+ey+f)/w), where w = gx+hy+1. */
export function homographyCoefficients(from: Corners, to: Corners): number[] {
  const rows = from.flatMap(({ x, y }, i) => {
    const { x: X, y: Y } = to[i];
    return [
      [x, y, 1, 0, 0, 0, -x * X, -y * X, X],
      [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y],
    ];
  });
  // Gauss-Jordan elimination with partial pivoting.
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    if (Math.abs(rows[pivot][col]) < 1e-9) throw new Error("The corners do not form a four-sided shape.");
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c < 9; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => row[8] / row[i]);
}

/** Byte offset of the pixel under a point, clamped to the image. */
export function pixelOffset({ width, height }: Pixels, p: Point): number {
  const x = Math.min(width - 1, Math.max(0, Math.floor(p.x)));
  const y = Math.min(height - 1, Math.max(0, Math.floor(p.y)));
  return (y * width + x) * 4;
}

const SAMPLES = 5;

/** Per-channel median over the central part of a rectangle in chart coordinates. */
export function sampleRect(
  image: Pixels,
  map: Mapping,
  x: number,
  y: number,
  w: number,
  h: number,
  central = 0.5,
): Rgb {
  const channels: number[][] = [[], [], []];
  const start = (1 - central) / 2;
  for (let i = 0; i < SAMPLES; i++) {
    for (let j = 0; j < SAMPLES; j++) {
      const offset = pixelOffset(
        image,
        map({ x: x + w * (start + (central * i) / (SAMPLES - 1)), y: y + h * (start + (central * j) / (SAMPLES - 1)) }),
      );
      channels.forEach((values, c) => values.push(image.data[offset + c]));
    }
  }
  return channels.map((values) => values.sort((a, b) => a - b)[values.length >> 1]) as Rgb;
}

export interface Samples {
  cells: Rgb[];
  strip: Rgb[];
}

export interface SampleOptions {
  /** Share of a square's width that is sampled. */
  central?: number;
  /** Shift of each square's sample, in squares. */
  offsets?: Point[];
}

export function sampleChart(
  image: Pixels,
  map: Mapping,
  size: number,
  colors: number,
  { central = 0.5, offsets }: SampleOptions = {},
): Samples {
  const side = GRID.side / size;
  const cells = Array.from({ length: size * size }, (_, i) => {
    const dx = offsets?.[i].x ?? 0;
    const dy = offsets?.[i].y ?? 0;
    const x = GRID.x + ((i % size) + dx) * side;
    const y = GRID.y + (Math.floor(i / size) + dy) * side;
    return sampleRect(image, map, x, y, side, side, central);
  });
  const swatch = STRIP.width / colors;
  const strip = Array.from({ length: colors }, (_, i) =>
    sampleRect(image, map, STRIP.x + i * swatch, STRIP.y, swatch, STRIP.height),
  );
  return { cells, strip };
}
