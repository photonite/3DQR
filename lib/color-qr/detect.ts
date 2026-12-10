// Finds the four corner markers of a color QR code in a photo.

import { rgbDistance, toLab } from "../vision/color";
import { GRID, MARKER, STRIP, type Pixels, type Point, type Rgb } from "../vision/layout";
import { homography, pixelOffset, sampleRect, UNIT_CORNERS, type Corners, type Mapping } from "../vision/sampling";
import { PALETTE_8 } from "./palette";

const COLORS = PALETTE_8.length;
/** Long side of the reduced copy that is searched for markers. */
const SEARCH_SIZE = 1400;
const MIN_MARKER_PIXELS = 7;
/** The most squares considered, the most square-like first. */
const MAX_CANDIDATES = 120;

// --- Candidates: small dark squares with white around them ---

export interface Candidate {
  x: number;
  y: number;
  /** Side length in photo pixels. */
  side: number;
  /** How far from a perfect square, 0 for none. */
  error: number;
}

/** A reduced gray copy, each pixel the mean of a block of the photo. */
function reduce({ data, width, height }: Pixels) {
  const factor = Math.max(1, Math.ceil(Math.max(width, height) / SEARCH_SIZE));
  const w = Math.floor(width / factor);
  const h = Math.floor(height / factor);
  const gray = new Float32Array(w * h);
  for (let y = 0; y < h * factor; y++) {
    for (let x = 0; x < w * factor; x++) {
      const i = (y * width + x) * 4;
      gray[Math.floor(y / factor) * w + Math.floor(x / factor)] +=
        (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / factor ** 2;
    }
  }
  return { gray, w, h, factor };
}

/** The mean of the square neighborhood of every pixel. */
function localMeans(gray: Float32Array, w: number, h: number): Float32Array {
  const sums = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += gray[y * w + x];
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row;
    }
  }
  const radius = Math.round(Math.max(w, h) / 16);
  const means = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const left = Math.max(0, x - radius);
      const right = Math.min(w, x + radius + 1);
      const sum =
        sums[bottom * (w + 1) + right] - sums[top * (w + 1) + right] - sums[bottom * (w + 1) + left] + sums[top * (w + 1) + left];
      means[y * w + x] = sum / ((right - left) * (bottom - top));
    }
  }
  return means;
}

export function findCandidates(image: Pixels): Candidate[] {
  const { gray, w, h, factor } = reduce(image);
  const means = localMeans(gray, w, h);
  const dark = (i: number) => gray[i] < means[i] * 0.6;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const largest = Math.max(w, h) / 12;
  const found: Candidate[] = [];

  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !dark(start)) continue;
    seen[start] = 1;
    queue[0] = start;
    let count = 1;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, level = 0;
    for (let n = 0; n < count; n++) {
      const p = queue[n];
      const x = p % w;
      const y = (p - x) / w;
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
      level += gray[p];
      for (const next of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (next >= 0 && next < w * h && !seen[next] && dark(next)) {
          seen[next] = 1;
          queue[count++] = next;
        }
      }
    }

    const side = Math.sqrt(count);
    if (side < MIN_MARKER_PIXELS || side > largest) continue;
    const cx = sx / count;
    const cy = sy / count;
    // Second moments, counting each pixel's own area.
    const vx = sxx / count - cx * cx + 1 / 12;
    const vy = syy / count - cy * cy + 1 / 12;
    const vxy = sxy / count - cx * cy;
    const det = vx * vy - vxy * vxy;
    // A square, however rotated or sheared, has area = 12 * sqrt(det).
    const compactness = count / (12 * Math.sqrt(det));
    const spread = Math.sqrt(((vx - vy) / 2) ** 2 + vxy ** 2);
    const elongation = ((vx + vy) / 2 + spread) / ((vx + vy) / 2 - spread);
    if (!(compactness > 0.85 && compactness < 1.12 && elongation < 2.2)) continue;

    // White all around: outside the square's corners and inside the marker's white margin.
    // Light is judged against the square itself; colorless rules out squares among code modules.
    const own = level / count;
    const middle = Math.round(cy) * w + Math.round(cx);
    const light = own + (means[middle] - own) * 0.5;
    let around = 0;
    for (let a = 0; a < 16; a++) {
      const x = Math.round(cx + side * 0.85 * Math.cos((a * Math.PI) / 8));
      const y = Math.round(cy + side * 0.85 * Math.sin((a * Math.PI) / 8));
      if (x < 0 || y < 0 || x >= w || y >= h || gray[y * w + x] <= light) continue;
      const i = pixelOffset(image, { x: (x + 0.5) * factor, y: (y + 0.5) * factor });
      const [r, g, b] = [image.data[i], image.data[i + 1], image.data[i + 2]];
      if (Math.max(r, g, b) - Math.min(r, g, b) <= 0.45 * Math.max(r, g, b)) around++;
    }
    if (around < 15) continue;
    found.push({
      x: (cx + 0.5) * factor,
      y: (cy + 0.5) * factor,
      side: side * factor,
      error: Math.abs(compactness - 1) + (elongation - 1) / 10,
    });
  }
  return found.sort((a, b) => a.error - b.error).slice(0, MAX_CANDIDATES);
}

// --- Groups of four that could be one code's markers ---

/** Marker centers are 25 marker sides apart; perspective and blur widen the range. */
const SIDES = { min: 15, max: 42, diagonal: 62 };

function compatible(a: Candidate, b: Candidate): boolean {
  const ratio = a.side / b.side;
  if (ratio < 0.65 || ratio > 1.55) return false;
  const distance = Math.hypot(a.x - b.x, a.y - b.y) / ((a.side + b.side) / 2);
  return distance > SIDES.min && distance < SIDES.diagonal;
}

/** The four points in clockwise order as seen on screen, if they form a plausible square. */
function ordered(group: Candidate[]): Candidate[] | undefined {
  const cx = group.reduce((n, p) => n + p.x, 0) / 4;
  const cy = group.reduce((n, p) => n + p.y, 0) / 4;
  const points = [...group].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const edges = points.map((p, i) => ({ x: points[(i + 1) % 4].x - p.x, y: points[(i + 1) % 4].y - p.y }));
  const convex = edges.every((e, i) => e.x * edges[(i + 1) % 4].y - e.y * edges[(i + 1) % 4].x > 0);
  if (!convex) return undefined;
  const side = group.reduce((n, p) => n + p.side, 0) / 4;
  const lengths = edges.map((e) => Math.hypot(e.x, e.y));
  const shortest = Math.min(...lengths);
  const longest = Math.max(...lengths);
  if (shortest < SIDES.min * side || longest > SIDES.max * side || longest > 1.8 * shortest) return undefined;
  return points;
}

// --- Deciding by what lies between the markers ---

const luminance = ([r, g, b]: Rgb) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Chart positions that are white in every code: left and right margins, bottom, and beside the strip. */
const WHITE_SPOTS: Point[] = [
  ...[0.15, 0.3, 0.45, 0.6, 0.75, 0.85].flatMap((t) => [{ x: 0.03, y: t }, { x: 0.97, y: t }]),
  ...[0.15, 0.3, 0.45, 0.6, 0.75, 0.85].map((t) => ({ x: t, y: 1 })),
  { x: 0.04, y: 0.07 },
  { x: 0.96, y: 0.07 },
];

/** Positions evenly over the code's grid, as fractions of its side. */
const STEPS = Array.from({ length: 20 }, (_, i) => (i + 0.5) / 20);
const onGrid = (u: number, v: number): Point => ({ x: GRID.x + u * GRID.side, y: GRID.y + v * GRID.side });
const GRID_SPOTS = STEPS.flatMap((v) => STEPS.map((u) => onGrid(u, v)));
/** A band inside each of the four sides of the grid. */
const GRID_SIDES: Point[][] = [
  (t: number, d: number) => onGrid(t, d),
  (t: number, d: number) => onGrid(t, 1 - d),
  (t: number, d: number) => onGrid(d, t),
  (t: number, d: number) => onGrid(1 - d, t),
].map((at) => [0.02, 0.05, 0.08, 0.11].flatMap((depth) => STEPS.map((t) => at(t, depth))));

/** The markers' size must agree with the scale of the mapping at each corner. */
function sizesFit(map: Mapping, points: Candidate[]): boolean {
  return UNIT_CORNERS.every((corner, i) => {
    const at = map(corner);
    const along = map({ x: corner.x + (corner.x ? -MARKER : MARKER), y: corner.y });
    const down = map({ x: corner.x, y: corner.y + (corner.y ? -MARKER : MARKER) });
    const area = Math.abs((along.x - at.x) * (down.y - at.y) - (along.y - at.y) * (down.x - at.x));
    const ratio = points[i].side / Math.sqrt(area);
    return ratio > 0.7 && ratio < 1.4;
  });
}

/**
 * Whether these corners put a color strip, a white margin and a colored grid
 * where a code has them. Returns the share of the grid that is colored, higher
 * for a better fit, or undefined if this is not a code.
 */
function codeScore(image: Pixels, map: Mapping): number | undefined {
  const swatch = STRIP.width / COLORS;
  const sample = (i: number) => sampleRect(image, map, STRIP.x + i * swatch, STRIP.y, swatch, STRIP.height);
  // Cheap rejection first, from single pixels: the last swatch is black and the first is white.
  const at = (i: number) => {
    const offset = pixelOffset(image, map({ x: STRIP.x + (i + 0.5) * swatch, y: STRIP.y + STRIP.height / 2 }));
    return luminance([image.data[offset], image.data[offset + 1], image.data[offset + 2]]);
  };
  if (at(COLORS - 1) > at(0) * 0.6) return undefined;

  const white = sample(0);
  const black = sample(COLORS - 1);
  // Dark and gray. Not necessarily the darkest: on some screens blue photographs darker than black.
  const [, a, b] = toLab(black);
  if (luminance(black) > luminance(white) * 0.6 || Math.hypot(a, b) > 25) return undefined;
  const swatches = [white, ...Array.from({ length: COLORS - 2 }, (_, i) => sample(i + 1)), black];
  const labs = swatches.map(toLab);
  let closest = Infinity;
  for (let i = 0; i < COLORS; i++) {
    for (let j = i + 1; j < COLORS; j++) closest = Math.min(closest, rgbDistance(labs[i], labs[j]));
  }
  if (closest < 10 ** 2) return undefined;

  /** Lightness, and how far the hue is from the strip's white. */
  const look = (p: Point) => {
    const i = pixelOffset(image, map(p));
    const color: Rgb = [image.data[i], image.data[i + 1], image.data[i + 2]];
    const [, a, b] = toLab(color);
    return { light: luminance(color) >= luminance(white) * 0.6, hue: Math.hypot(a - labs[0][1], b - labs[0][2]) };
  };
  const isWhite = (p: Point) => {
    const { light, hue } = look(p);
    return light && hue <= 15;
  };
  const colored = (spots: Point[]) => spots.filter((p) => look(p).hue > 15).length / spots.length;
  // White margin around the code ...
  if (WHITE_SPOTS.filter((p) => !isWhite(p)).length > 2) return undefined;
  // ... and color reaching all four sides of the grid. A marker placed too far
  // out would put one of these sides outside the code.
  if (GRID_SIDES.some((side) => colored(side) < 0.05)) return undefined;
  return colored(GRID_SPOTS);
}

/** The marker centers in the order top left, top right, bottom right, bottom left, if found. */
export function detectMarkers(image: Pixels): Corners | undefined {
  const candidates = findCandidates(image);
  const partners = candidates.map((a, i) => candidates.flatMap((b, j) => (j > i && compatible(a, b) ? [j] : [])));
  const linked = partners.map((list) => new Set(list));
  let best: { corners: Corners; score: number } | undefined;

  const consider = (group: Candidate[]) => {
    const points = ordered(group);
    if (!points) return;
    let map: Mapping;
    try {
      map = homography(UNIT_CORNERS, points as unknown as Corners);
    } catch {
      return;
    }
    if (!sizesFit(map, points)) return;
    // Try each side of the square as the top.
    let turned = map;
    for (let turn = 0; turn < 4; turn++) {
      const score = codeScore(image, turned);
      if (score !== undefined && (!best || score > best.score)) {
        const corners = points.map((_, i) => points[(i + turn) % 4]).map(({ x, y }) => ({ x, y }));
        best = { corners: corners as unknown as Corners, score };
      }
      const previous = turned;
      turned = ({ x, y }) => previous({ x: 1 - y, y: x });
    }
  };

  partners.forEach((list, a) => {
    for (const b of list) {
      for (const c of list) {
        if (c <= b || !linked[b].has(c)) continue;
        for (const d of list) {
          if (d <= c || !linked[b].has(d) || !linked[c].has(d)) continue;
          consider([a, b, c, d].map((i) => candidates[i]));
        }
      }
    }
  });
  return best?.corners;
}
