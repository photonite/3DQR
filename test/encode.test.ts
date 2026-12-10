import { expect, test } from "vitest";
import { encode, MODULE_PIXELS, PALETTE, QUIET_ZONE, type RGBAImage } from "../lib/color-qr";
import { randomBytes } from "./helpers";

const pixel = ({ data, width }: RGBAImage, x: number, y: number) =>
  Array.from(data.slice((y * width + x) * 4, (y * width + x) * 4 + 4));

const image = encode(randomBytes(500));
const modules = image.width / MODULE_PIXELS - 2 * QUIET_ZONE;
const moduleColor = (row: number, col: number) =>
  pixel(image, (col + QUIET_ZONE) * MODULE_PIXELS, (row + QUIET_ZONE) * MODULE_PIXELS).slice(0, 3);

test("uses only table colors, fully opaque", () => {
  const table = new Set(PALETTE.map((c) => `${c.join()},255`));
  const used = new Set<string>();
  for (let i = 0; i < image.data.length; i += 4) used.add(image.data.slice(i, i + 4).join());
  expect([...used].filter((c) => !table.has(c))).toEqual([]);
  expect(used.size).toBe(16);
});

test("finder patterns are black and white", () => {
  for (const [top, left] of [[0, 0], [0, modules - 7], [modules - 7, 0]]) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        expect(moduleColor(top + r, left + c)).toEqual(ring === 2 ? [255, 255, 255] : [0, 0, 0]);
      }
    }
  }
});

test("has a white quiet zone of 4 modules", () => {
  const margin = QUIET_ZONE * MODULE_PIXELS;
  expect(QUIET_ZONE).toBeGreaterThanOrEqual(4);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const inMargin = x < margin || y < margin || x >= image.width - margin || y >= image.height - margin;
      if (inMargin && pixel(image, x, y).join() !== "255,255,255,255") throw new Error(`colored at ${x},${y}`);
    }
  }
});
