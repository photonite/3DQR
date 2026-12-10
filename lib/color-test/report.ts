// Scores each reading method against the chart's known content.

import { unitLength } from "../vision/align";
import { GRID, type Pixels, type Rgb } from "../vision/layout";
import type { Corners } from "../vision/sampling";
import { chartCells, type ChartSize, type PaletteSize } from "./chart";
import { METHODS, readChart, type MethodId } from "./readers";

export const REGIONS = 5;

export interface Result {
  accuracy: number;
  /** Share of each color's squares read correctly. */
  perColor: number[];
  /** confusion[actual][read] = number of squares. */
  confusion: number[][];
  /** Wrong reads, most frequent first. */
  confusedPairs: { actual: number; read: number; count: number }[];
  /** Per bit layer: share of squares with that bit wrong, and a rough 8-square codeword estimate. */
  layers: { errorRate: number; codewordErrorEstimate: number }[];
}

export interface MethodResult extends Result {
  /** Accuracy in a 5 by 5 split of the grid, row by row. */
  regions: number[][];
  /** The color index read in every square, row by row, one hex digit each. */
  reads: string;
}

export interface Report {
  size: ChartSize;
  colors: PaletteSize;
  pixelsPerSquare: number;
  methods: Record<MethodId, MethodResult>;
  /** Strip colors as photographed. */
  stripColors: Rgb[];
  warning?: string;
}

export function summarize(actual: number[], read: number[], colors: PaletteSize): Result {
  const confusion = Array.from({ length: colors }, () => new Array<number>(colors).fill(0));
  actual.forEach((a, i) => confusion[a][read[i]]++);
  const correct = confusion.reduce((n, row, i) => n + row[i], 0);
  const confusedPairs = confusion
    .flatMap((row, a) => row.map((count, r) => ({ actual: a, read: r, count })))
    .filter((p) => p.actual !== p.read && p.count > 0)
    .sort((a, b) => b.count - a.count);
  const layers = Array.from({ length: Math.log2(colors) }, (_, bit) => {
    const errorRate = actual.filter((a, i) => (a ^ read[i]) & (1 << bit)).length / actual.length;
    return { errorRate, codewordErrorEstimate: 1 - (1 - errorRate) ** 8 };
  });
  return {
    accuracy: correct / actual.length,
    perColor: confusion.map((row, i) => row[i] / Math.max(1, row.reduce((n, c) => n + c, 0))),
    confusion,
    confusedPairs,
    layers,
  };
}

function regionAccuracy(actual: number[], read: number[], size: number): number[][] {
  const right = Array.from({ length: REGIONS }, () => new Array<number>(REGIONS).fill(0));
  const total = Array.from({ length: REGIONS }, () => new Array<number>(REGIONS).fill(0));
  actual.forEach((color, i) => {
    const row = Math.floor((Math.floor(i / size) * REGIONS) / size);
    const col = Math.floor(((i % size) * REGIONS) / size);
    total[row][col]++;
    if (read[i] === color) right[row][col]++;
  });
  return right.map((row, r) => row.map((n, c) => n / total[r][c]));
}

export function analyze(
  image: Pixels,
  corners: Corners,
  size: ChartSize,
  colors: PaletteSize = 16,
): Report {
  const actual = chartCells(size, colors);
  const { reads, stripColors } = readChart(image, corners, size, colors);
  const methods = Object.fromEntries(
    METHODS.map(({ id }) => [
      id,
      {
        ...summarize(actual, reads[id], colors),
        regions: regionAccuracy(actual, reads[id], size),
        reads: reads[id].map((c) => c.toString(16)).join(""),
      },
    ]),
  ) as Record<MethodId, MethodResult>;
  return {
    size,
    colors,
    pixelsPerSquare: (unitLength(corners) * GRID.side) / size,
    methods,
    stripColors,
    // Four times what random guessing would score.
    warning:
      methods.strip.accuracy < 4 / colors
        ? "Very few squares match. Check that the chart size, the colors and the corner order are right."
        : undefined,
  };
}
