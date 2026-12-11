// Reads a code by sampling it, from the positions of the chart's four marker places.

import { gridOffsets, refineCorners, unitLength } from "../vision/align";
import { nearestOf, toLab } from "../vision/color";
import { GRID, STRIP, type Pixels, type Rgb } from "../vision/layout";
import { homography, sampleChart, sampleRect, UNIT_CORNERS, type Corners, type Mapping } from "../vision/sampling";
import { ColorQRError, LAYERS, unframe } from "./format";
import { layerImage, readLayer } from "./layers";
import { PALETTE_8 } from "./palette";
import { unpack, type Outcome } from "./payload";

const COLORS = PALETTE_8.length;
/** Module counts of QR versions 1 to 40. */
const SIZES = Array.from({ length: 40 }, (_, i) => 21 + 4 * i);
const NEAR_SIZES_TRIED = 5;
const OTHER_SIZES_TRIED = 3;

const luminance = ([r, g, b]: Rgb) => 0.299 * r + 0.587 * g + 0.114 * b;

/** The brightness halfway between the photographed white and black. */
function darkThreshold(image: Pixels, map: Mapping): number {
  const swatch = STRIP.width / COLORS;
  const at = (i: number) => luminance(sampleRect(image, map, STRIP.x + i * swatch, STRIP.y, swatch, STRIP.height));
  return (at(0) + at(COLORS - 1)) / 2;
}

/**
 * Estimates the module count from the top left finder pattern: along its
 * diagonal, five runs (dark, light, dark, light, dark) span 7 modules.
 */
function estimateSize(image: Pixels, map: Mapping, threshold: number): number | undefined {
  const step = GRID.side / 2000;
  const runs: number[] = [];
  let dark = false;
  let start: number | undefined;
  // Begin slightly outside the grid corner, in case the mapping is a little off.
  for (let t = -0.01; t < GRID.side * 0.5; t += step) {
    const p = map({ x: GRID.x + t, y: GRID.y + t });
    const isDark = luminance(sampleRect(image, () => p, 0, 0, 0, 0)) < threshold;
    if (isDark === dark) continue;
    dark = isDark;
    if (start === undefined) start = t;
    else runs.push(t);
    if (runs.length === 5) return (7 * GRID.side) / (runs[4] - start);
  }
  return undefined;
}

/** How well the finder and timing patterns match if the code had `size` modules. */
function patternScore(image: Pixels, map: Mapping, size: number, threshold: number): number {
  const side = GRID.side / size;
  let right = 0;
  let total = 0;
  const check = (col: number, row: number, dark: boolean) => {
    const rgb = sampleRect(image, map, GRID.x + col * side, GRID.y + row * side, side, side, 0.4);
    total++;
    if (luminance(rgb) < threshold === dark) right++;
  };
  for (let i = 8; i < size - 8; i++) {
    check(i, 6, i % 2 === 0);
    check(6, i, i % 2 === 0);
  }
  for (const [left, top] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) check(left + c, top + r, Math.max(Math.abs(r - 3), Math.abs(c - 3)) !== 2);
    }
  }
  return right / total;
}

/**
 * The most likely module counts, best first: those near the estimate, then the
 * best pattern matches of any size, in case the estimate is badly off.
 */
function candidateSizes(image: Pixels, map: Mapping): number[] {
  const threshold = darkThreshold(image, map);
  const estimate = estimateSize(image, map, threshold);
  const ranked = SIZES.map((size) => ({ size, score: patternScore(image, map, size, threshold) }))
    .sort((a, b) => b.score - a.score)
    .map((c) => c.size);
  const near = ranked
    .filter((size) => estimate && Math.abs(size - estimate) <= Math.max(8, estimate * 0.12))
    .slice(0, NEAR_SIZES_TRIED);
  return [...near, ...ranked.filter((size) => !near.includes(size)).slice(0, OTHER_SIZES_TRIED)];
}

async function decodeValues(values: number[], size: number) {
  const parts: Uint8Array[] = [];
  for (let bit = 0; bit < LAYERS; bit++) parts.push(await readLayer(layerImage(values, size, bit)));
  return unframe(parts);
}

export interface ReadOptions {
  /** Try only this many of the most likely code sizes, to give up sooner. */
  sizes?: number;
  /** Move the corners onto their markers first. Off for corners that were found by the code's finder patterns. */
  refine?: boolean;
}

export async function readFromCorners(image: Pixels, clicked: Corners, options: ReadOptions = {}): Promise<Outcome> {
  const unreadable = () =>
    new ColorQRError(
      "UNREADABLE",
      "Could not read the code. Take a sharper photo.",
    );
  let map: Mapping;
  try {
    map = homography(UNIT_CORNERS, options.refine === false ? clicked : refineCorners(image, clicked));
  } catch {
    throw unreadable();
  }
  // Fewer than 2 pixels per unit of the smallest code is no photo of a code.
  if (unitLength(clicked) * GRID.side < 2 * SIZES[0]) throw unreadable();

  const sizes = candidateSizes(image, map).slice(0, options.sizes);
  // First every size as mapped, which is quick; then again following the screen's curve.
  for (const adjust of [false, true]) {
    for (const size of sizes) {
      const offsets = adjust ? gridOffsets(image, map, size) : undefined;
      const { cells, strip } = sampleChart(image, map, size, COLORS, { offsets });
      const references = strip.map(toLab);
      let framed;
      try {
        framed = await decodeValues(cells.map((cell) => nearestOf(references, toLab(cell))), size);
      } catch (e) {
        // A bad checksum or version means the layers did decode: the size is right.
        if (e instanceof ColorQRError && e.code === "UNSUPPORTED_VERSION") throw e;
        if (e instanceof ColorQRError && e.code === "CORRUPTED" && adjust) throw e;
        continue;
      }
      // The code is read and its checksum matches: an unpacking error is final.
      return unpack(framed);
    }
  }
  throw unreadable();
}
