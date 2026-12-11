import { describe, expect, test } from "vitest";
import { crc32 } from "../lib/color-qr/format";
import {
  CHART_SIZES,
  chartCells,
  PALETTE_SIZES,
  PALETTES,
  renderChart,
} from "../lib/color-test/chart";
import { METHODS } from "../lib/color-test/readers";
import { analyze, summarize } from "../lib/color-test/report";
import { refineCorners } from "../lib/vision/align";
import { GRID, MARGIN_PIXELS, UNIT_PIXELS, type Pixels, type Point } from "../lib/vision/layout";
import { homography, type Corners } from "../lib/vision/sampling";
import { randomBytes } from "./helpers";

const lo = MARGIN_PIXELS;
const hi = MARGIN_PIXELS + UNIT_PIXELS;
const exact: Corners = [{ x: lo, y: lo }, { x: hi, y: lo }, { x: hi, y: hi }, { x: lo, y: hi }];

/** A synthetic photo: the chart's marker centers land on `to`. */
function photograph(chart: Pixels, to: Corners, width: number, height: number): Pixels {
  const back = homography(to, exact);
  const data = new Uint8ClampedArray(width * height * 4).fill(60);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = back({ x: x + 0.5, y: y + 0.5 });
      const cx = Math.floor(p.x);
      const cy = Math.floor(p.y);
      if (cx < 0 || cy < 0 || cx >= chart.width || cy >= chart.height) continue;
      const from = (cy * chart.width + cx) * 4;
      data.set(chart.data.subarray(from, from + 4), (y * width + x) * 4);
    }
  }
  return { data, width, height };
}

/** Builds an image where each pixel is taken from `source(x, y)` of the original. */
function remap(image: Pixels, source: (x: number, y: number) => Point): Pixels {
  const data = new Uint8ClampedArray(image.data.length);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const p = source(x, y);
      const sx = Math.min(image.width - 1, Math.max(0, Math.round(p.x)));
      const sy = Math.min(image.height - 1, Math.max(0, Math.round(p.y)));
      const from = (sy * image.width + sx) * 4;
      data.set(image.data.subarray(from, from + 4), (y * image.width + x) * 4);
    }
  }
  return { ...image, data };
}

function boxBlur({ data, width, height }: Pixels, radius: number): Pixels {
  let current = data;
  for (const [stepX, stepY] of [[1, 0], [0, 1]]) {
    const next = new Uint8ClampedArray(current.length).fill(255);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let k = -radius; k <= radius; k++) {
            const px = Math.min(width - 1, Math.max(0, x + k * stepX));
            const py = Math.min(height - 1, Math.max(0, y + k * stepY));
            sum += current[(py * width + px) * 4 + c];
          }
          next[(y * width + x) * 4 + c] = sum / (2 * radius + 1);
        }
      }
    }
    current = next;
  }
  return { data: current, width, height };
}

const kinds = PALETTE_SIZES.flatMap((colors) => CHART_SIZES.map((size) => [size, colors] as const));

describe("chart", () => {
  test("rendered pixels are pinned, so that a change to the layout is a decision", () => {
    const fingerprint = (size: 25 | 41 | 97, colors: 16 | 8) => crc32(new Uint8Array(renderChart(size, colors).data.buffer));
    expect([fingerprint(25, 16), fingerprint(97, 8), fingerprint(41, 8)]).toEqual([2165934756, 3747549512, 4111956392]);
  });

  test("16-color charts of the first sizes are unchanged", () => {
    const fingerprint = (size: 25 | 57 | 97) => crc32(Uint8Array.from(chartCells(size)));
    expect([fingerprint(25), fingerprint(57), fingerprint(97)]).toEqual([1701349166, 1661643781, 4256979180]);
  });

  test.each(kinds)("size %i with %i colors is deterministic and balanced", (size, colors) => {
    const cells = chartCells(size, colors);
    expect(cells).toEqual(chartCells(size, colors));
    expect(cells).toHaveLength(size * size);
    const counts = PALETTES[colors].colors.map((_, color) => cells.filter((c) => c === color).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  test.each(kinds)("size %i with %i colors renders with its palette only", (size, colors) => {
    const { data } = renderChart(size, colors);
    const table = new Set(PALETTES[colors].colors.map((c) => c.join()));
    const used = new Set<string>();
    for (let i = 0; i < data.length; i += 4) used.add(data.slice(i, i + 3).join());
    expect([...used].filter((c) => !table.has(c))).toEqual([]);
    expect(used.size).toBe(colors);
  });
});

describe("analysis", () => {
  test.each(kinds)("every method reads the exact %i chart with %i colors at 100%%", (size, colors) => {
    const report = analyze(renderChart(size, colors), exact, size, colors);
    for (const { id } of METHODS) {
      expect(report.methods[id].accuracy, id).toBe(1);
      expect(report.methods[id].confusedPairs, id).toEqual([]);
      expect(report.methods[id].layers).toHaveLength(Math.log2(colors));
    }
    expect(report.warning).toBeUndefined();
    expect(report.pixelsPerSquare).toBeCloseTo((UNIT_PIXELS * GRID.side) / size);
  }, 30_000);

  test.each(CHART_SIZES)("a tilted photo of chart %i reads correctly", (size) => {
    const tilted: Corners = [{ x: 220, y: 130 }, { x: 1350, y: 210 }, { x: 1480, y: 1330 }, { x: 90, y: 1250 }];
    const report = analyze(photograph(renderChart(size), tilted, 1600, 1500), tilted, size);
    for (const id of ["table", "strip", "corners", "grid", "all"] as const) {
      expect(report.methods[id].accuracy, id).toBeGreaterThan(0.999);
    }
  }, 30_000);

  test("a color cast hurts the table method but not the strip method", () => {
    const chart = renderChart(25);
    for (let i = 0; i < chart.data.length; i += 4) {
      chart.data[i] = chart.data[i] * 0.55 + 70;
      chart.data[i + 1] = chart.data[i + 1] * 0.5 + 20;
      chart.data[i + 2] = chart.data[i + 2] * 0.45 + 10;
    }
    const report = analyze(chart, exact, 25);
    expect(report.stripColors[0]).toEqual([210, 148, 125]);
    expect(report.methods.strip.accuracy).toBe(1);
    expect(report.methods.table.accuracy).toBeLessThan(1);
  });

  test("an off-center click is moved to the marker center", () => {
    const off: Corners = [
      { x: lo + 13, y: lo - 11 },
      { x: hi - 12, y: lo + 9 },
      { x: hi + 10, y: hi + 12 },
      { x: lo - 14, y: hi - 8 },
    ];
    const chart = renderChart(57);
    refineCorners(chart, off).forEach((p, i) => {
      expect(Math.hypot(p.x - exact[i].x, p.y - exact[i].y)).toBeLessThan(1);
    });
    const report = analyze(chart, off, 57);
    expect(report.methods.strip.accuracy).toBeLessThan(0.8);
    expect(report.methods.corners.accuracy).toBe(1);
  });

  test("grid adjustment recovers a bulged middle", () => {
    const size = 57;
    const pixels = ((UNIT_PIXELS * GRID.side) / size) * 0.8; // 0.8 of a square
    const bulge = (x: number, y: number) => {
      const wave = Math.sin((Math.PI * (x - lo)) / UNIT_PIXELS) * Math.sin((Math.PI * (y - lo)) / UNIT_PIXELS);
      const inside = x > lo && x < hi && y > lo && y < hi;
      return { x: x - (inside ? pixels * wave : 0), y };
    };
    const report = analyze(remap(renderChart(size), bulge), exact, size);
    expect(report.methods.strip.accuracy).toBeLessThan(0.7);
    expect(report.methods.grid.accuracy).toBeGreaterThan(0.95);
    // The error is visible in the middle region, not at the left edge.
    expect(report.methods.strip.regions[2][2]).toBeLessThan(report.methods.strip.regions[0][0]);
  });

  test("bleed correction helps a blurred chart", () => {
    const report = analyze(boxBlur(renderChart(97), 4), exact, 97);
    expect(report.methods.strip.accuracy).toBeLessThan(0.95);
    expect(report.methods.bleed.accuracy).toBeGreaterThan(report.methods.strip.accuracy);
  }, 30_000);

  test("lighting correction helps a chart darkened toward one side", () => {
    const chart = renderChart(25);
    for (let i = 0; i < chart.data.length; i += 4) {
      const x = (i / 4) % chart.width;
      const light = 1 - 0.65 * (x / chart.width);
      for (let c = 0; c < 3; c++) chart.data[i + c] *= light;
    }
    const report = analyze(chart, exact, 25);
    expect(report.methods.strip.accuracy).toBeLessThan(0.9);
    expect(report.methods.lighting.accuracy).toBeGreaterThan(0.98);
  });

  test("methods read what is shown, not what is expected", () => {
    const shown = Array.from(randomBytes(25 * 25, 7), (b) => b % 16);
    const report = analyze(renderChart(25, 16, shown), exact, 25);
    for (const { id } of METHODS) {
      expect(report.methods[id].reads, id).toBe(shown.map((c) => c.toString(16)).join(""));
      expect(report.methods[id].accuracy).toBeLessThan(0.2);
    }
    expect(report.warning).toMatch(/chart size/);
  });

  test("the wrong palette warns", () => {
    expect(analyze(renderChart(25, 16), exact, 25, 8).warning).toBeDefined();
  });

  test("counts confusions and layer errors", () => {
    const result = summarize([0, 0, 0, 10, 10], [0, 1, 1, 8, 10], 16);
    expect(result.accuracy).toBe(2 / 5);
    expect(result.confusedPairs).toEqual([
      { actual: 0, read: 1, count: 2 },
      { actual: 10, read: 8, count: 1 },
    ]);
    expect(result.layers.map((l) => l.errorRate)).toEqual([2 / 5, 1 / 5, 0, 0]);
    expect(result.layers[1].codewordErrorEstimate).toBeCloseTo(1 - 0.8 ** 8);
  });

  test("collinear corners are rejected", () => {
    const line: Corners = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
    expect(() => analyze(renderChart(25), line, 25)).toThrow("four-sided");
  });
});
