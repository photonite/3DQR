// Reading improvements. None of them may use the chart's expected colors.

import { GRID, MARKER, STRIP, type ChartSize, type Pixels, type Point, type Rgb } from "./chart";
import { pixelOffset, sampleRect, type Corners, type Mapping, type Samples } from "./sampling";

/** Mean length in photo pixels of one chart unit (the distance between markers). */
export function unitLength(corners: Corners): number {
  return corners.reduce((sum, p, i) => sum + Math.hypot(corners[(i + 1) % 4].x - p.x, corners[(i + 1) % 4].y - p.y), 0) / 4;
}

// --- Corner refinement ---

function refineCorner(image: Pixels, click: Point, markerPixels: number): Point {
  const radius = Math.ceil(1.2 * markerPixels);
  const left = Math.max(0, Math.round(click.x) - radius);
  const top = Math.max(0, Math.round(click.y) - radius);
  const width = Math.min(image.width, Math.round(click.x) + radius) - left;
  const height = Math.min(image.height, Math.round(click.y) + radius) - top;
  if (width <= 0 || height <= 0) return click;

  const light = new Float64Array(width * height);
  let min = 255;
  let max = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = ((top + y) * image.width + left + x) * 4;
      const value = 0.299 * image.data[i] + 0.587 * image.data[i + 1] + 0.114 * image.data[i + 2];
      light[y * width + x] = value;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  const dark = (i: number) => light[i] < (min + max) / 2;

  // The dark pixel nearest to the click, within half a marker.
  let seed = -1;
  let nearest = markerPixels / 2;
  for (let i = 0; i < light.length; i++) {
    if (!dark(i)) continue;
    const distance = Math.hypot(left + (i % width) + 0.5 - click.x, top + Math.floor(i / width) + 0.5 - click.y);
    if (distance <= nearest) {
      seed = i;
      nearest = distance;
    }
  }
  if (seed < 0) return click;

  const seen = new Uint8Array(light.length);
  const queue = [seed];
  seen[seed] = 1;
  let sumX = 0;
  let sumY = 0;
  for (let n = 0; n < queue.length; n++) {
    const x = queue[n] % width;
    const y = Math.floor(queue[n] / width);
    // A dark area leaving the window is not a marker.
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) return click;
    sumX += x + 0.5;
    sumY += y + 0.5;
    for (const next of [queue[n] - 1, queue[n] + 1, queue[n] - width, queue[n] + width]) {
      if (!seen[next] && dark(next)) {
        seen[next] = 1;
        queue.push(next);
      }
    }
  }
  const area = queue.length / markerPixels ** 2;
  if (area < 0.4 || area > 2) return click;
  return { x: left + sumX / queue.length, y: top + sumY / queue.length };
}

export function refineCorners(image: Pixels, corners: Corners): Corners {
  const markerPixels = MARKER * unitLength(corners);
  return corners.map((p) => refineCorner(image, p, markerPixels)) as unknown as Corners;
}

// --- Local grid adjustment ---

const BLOCK = 8;
const SEARCH = 0.45; // squares around the neighbors' offset
const STEP = 0.1125;
const PROBES = [0.15, 0.383, 0.617, 0.85]; // covers 70% of a square

/** Color variation inside the squares of a block when sampled at an offset. */
function variation(image: Pixels, map: Mapping, size: number, cells: number[], dx: number, dy: number): number {
  const side = GRID.side / size;
  let total = 0;
  for (const cell of cells) {
    const x = GRID.x + ((cell % size) + dx) * side;
    const y = GRID.y + (Math.floor(cell / size) + dy) * side;
    const sum = [0, 0, 0];
    const squares = [0, 0, 0];
    for (const px of PROBES) {
      for (const py of PROBES) {
        const offset = pixelOffset(image, map({ x: x + px * side, y: y + py * side }));
        for (let c = 0; c < 3; c++) {
          const value = image.data[offset + c];
          sum[c] += value;
          squares[c] += value * value;
        }
      }
    }
    const n = PROBES.length ** 2;
    for (let c = 0; c < 3; c++) total += squares[c] / n - (sum[c] / n) ** 2;
  }
  return total / cells.length;
}

/**
 * Finds where squares really are, block by block. Blocks are solved from the
 * corners inward, each starting from its solved neighbors, so that a drift
 * larger than half a square can accumulate without jumping to the next square.
 */
export function gridOffsets(image: Pixels, map: Mapping, size: ChartSize): Point[] {
  const blocks = Math.ceil(size / BLOCK);
  const span = size / blocks;
  const center = (b: number) => (b + 0.5) * span;
  const order = Array.from({ length: blocks * blocks }, (_, i) => ({ bx: i % blocks, by: Math.floor(i / blocks) })).sort(
    (a, b) => cornerDistance(a) - cornerDistance(b),
  );
  function cornerDistance({ bx, by }: { bx: number; by: number }) {
    return Math.min(bx, blocks - 1 - bx) + Math.min(by, blocks - 1 - by);
  }

  const solved: (Point | undefined)[] = new Array(blocks * blocks);
  for (const { bx, by } of order) {
    const cells: number[] = [];
    for (let row = Math.round(by * span); row < Math.round((by + 1) * span); row++) {
      for (let col = Math.round(bx * span); col < Math.round((bx + 1) * span); col++) cells.push(row * size + col);
    }
    const near: Point[] = [];
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = bx + ox;
      const y = by + oy;
      const found = x >= 0 && y >= 0 && x < blocks && y < blocks ? solved[y * blocks + x] : undefined;
      if (found) near.push(found);
    }
    const prior = {
      x: near.reduce((n, p) => n + p.x, 0) / Math.max(1, near.length),
      y: near.reduce((n, p) => n + p.y, 0) / Math.max(1, near.length),
    };
    const tried: { x: number; y: number; score: number }[] = [];
    const steps = Math.round(SEARCH / STEP);
    for (let i = -steps; i <= steps; i++) {
      for (let j = -steps; j <= steps; j++) {
        const x = prior.x + i * STEP;
        const y = prior.y + j * STEP;
        tried.push({ x, y, score: variation(image, map, size, cells, x, y) });
      }
    }
    // Many offsets fit equally well on a sharp image; take the middle of them.
    const best = Math.min(...tried.map((t) => t.score));
    const good = tried.filter((t) => t.score <= best * 1.05 + 1);
    solved[by * blocks + bx] = {
      x: good.reduce((n, t) => n + t.x, 0) / good.length,
      y: good.reduce((n, t) => n + t.y, 0) / good.length,
    };
  }

  // Bilinear interpolation between block centers.
  const locate = (cell: number) => {
    const t = Math.min(blocks - 1, Math.max(0, (cell + 0.5 - center(0)) / span));
    const low = Math.floor(t);
    return { low, high: Math.min(blocks - 1, low + 1), f: t - low };
  };
  return Array.from({ length: size * size }, (_, i) => {
    const u = locate(i % size);
    const v = locate(Math.floor(i / size));
    const at = (x: number, y: number) => solved[y * blocks + x]!;
    const mix = (key: "x" | "y") =>
      (at(u.low, v.low)[key] * (1 - u.f) + at(u.high, v.low)[key] * u.f) * (1 - v.f) +
      (at(u.low, v.high)[key] * (1 - u.f) + at(u.high, v.high)[key] * u.f) * v.f;
    return { x: mix("x"), y: mix("y") };
  });
}

// --- Neighbor bleed correction ---

/** Undoes `reading = (1-a)*own + a*mean(neighbors)`, choosing `a` by how close results get to the strip. */
export function correctBleed({ cells, strip }: Samples, size: ChartSize): Samples {
  const neighbors = cells.map((_, i) => {
    const col = i % size;
    return [col > 0 ? i - 1 : -1, col < size - 1 ? i + 1 : -1, i - size, i + size].filter(
      (n) => n >= 0 && n < cells.length,
    );
  });
  let best = cells;
  let bestScore = Infinity;
  for (let step = 0; step <= 6; step++) {
    const a = step * 0.05;
    let own = cells;
    for (let iteration = 0; iteration < (a === 0 ? 0 : 6); iteration++) {
      own = cells.map(
        (cell, i) =>
          cell.map((value, c) => {
            const mean = neighbors[i].reduce((n, j) => n + own[j][c], 0) / neighbors[i].length;
            return (value - a * mean) / (1 - a);
          }) as Rgb,
      );
    }
    let score = 0;
    for (const [r, g, b] of own) {
      let nearest = Infinity;
      for (const [R, G, B] of strip) nearest = Math.min(nearest, (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2);
      score += nearest;
    }
    if (score < bestScore) {
      best = own;
      bestScore = score;
    }
  }
  return { cells: best, strip };
}

// --- Lighting correction ---

/** Solves a small linear system by Gaussian elimination. */
function solve(rows: number[][]): number[] {
  const n = rows.length;
  for (let col = 0; col < n; col++) {
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c <= n; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => row[n] / row[i]);
}

/** Positions of plain white around the grid. */
const WHITE_SPOTS: Point[] = Array.from({ length: 9 }, (_, i) => 0.1 + i * 0.1).flatMap((t) => [
  { x: 0.03, y: t },
  { x: 0.97, y: t },
  { x: t, y: 1.0 },
  { x: t, y: 0.01 },
]);

/** Fits white = c0 + c1*x + c2*y + c3*x*y per channel and divides it out. */
export function correctLighting(image: Pixels, map: Mapping, { cells, strip }: Samples, size: ChartSize): Samples {
  const spots = WHITE_SPOTS.map((p) => ({ ...p, white: sampleRect(image, map, p.x - 0.006, p.y - 0.006, 0.012, 0.012) }));
  const terms = ({ x, y }: Point) => [1, x, y, x * y];
  const fits = [0, 1, 2].map((c) =>
    solve(
      [0, 1, 2, 3].map((r) => [
        ...[0, 1, 2, 3].map((k) => spots.reduce((n, s) => n + terms(s)[r] * terms(s)[k], 0)),
        spots.reduce((n, s) => n + terms(s)[r] * s.white[c], 0),
      ]),
    ),
  );
  const correct = (color: Rgb, at: Point) =>
    color.map((value, c) => {
      const white = terms(at).reduce((n, t, k) => n + t * fits[c][k], 0);
      return (value * 255) / Math.max(32, white);
    }) as Rgb;
  const side = GRID.side / size;
  return {
    cells: cells.map((color, i) =>
      correct(color, { x: GRID.x + ((i % size) + 0.5) * side, y: GRID.y + (Math.floor(i / size) + 0.5) * side }),
    ),
    strip: strip.map((color, i) => correct(color, { x: STRIP.x + ((i + 0.5) * STRIP.width) / strip.length, y: STRIP.y + STRIP.height / 2 })),
  };
}
