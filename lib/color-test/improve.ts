// Color corrections tried by the photo test. None of them may use the chart's expected colors.

import { GRID, STRIP, type Pixels, type Point, type Rgb } from "../vision/layout";
import { sampleRect, type Mapping, type Samples } from "../vision/sampling";

// --- Neighbor bleed correction ---

/** Undoes `reading = (1-a)*own + a*mean(neighbors)`, choosing `a` by how close results get to the strip. */
export function correctBleed({ cells, strip }: Samples, size: number): Samples {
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
export function correctLighting(image: Pixels, map: Mapping, { cells, strip }: Samples, size: number): Samples {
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
