import { describe, expect, test } from "vitest";
import { encode, MIN_MODULE_PIXELS, PALETTE_8, type Code } from "../lib/color-qr";
import { GRID, STRIP } from "../lib/vision/layout";
import { randomBytes } from "./helpers";

// Random bytes do not compress, so they are stored as they are.
const codeOf = (bytes: number, level?: "M") => encode({ flags: 0, stored: randomBytes(bytes), size: bytes }, level);

/** Color of the pixel at a chart position. */
function at({ data, width, box, unit }: Code, u: number, v: number) {
  const x = Math.floor((u - box.left) * unit);
  const y = Math.floor((v - box.top) * unit);
  return Array.from(data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)).join();
}

test("uses only the 8 colors, fully opaque", () => {
  const image = codeOf(500);
  const table = new Set(PALETTE_8.map((c) => `${c.join()},255`));
  const used = new Set<string>();
  for (let i = 0; i < image.data.length; i += 4) used.add(image.data.slice(i, i + 4).join());
  expect([...used].filter((c) => !table.has(c))).toEqual([]);
  expect(used.size).toBe(8);
});

// 20 bytes make a 21 module code; 3000 and 6983 make large ones.
describe.each([[20, 21], [3000, 121], [6983, 177]])("%i bytes", (bytes, modules) => {
  const image = codeOf(bytes, "M");
  const side = GRID.side / modules;
  const moduleColor = (row: number, col: number) => at(image, GRID.x + (col + 0.5) * side, GRID.y + (row + 0.5) * side);

  test("finder patterns are black and white", () => {
    for (const [top, left] of [[0, 0], [0, modules - 7], [modules - 7, 0]]) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          expect(moduleColor(top + r, left + c)).toEqual(ring === 2 ? "255,255,255" : "0,0,0");
        }
      }
    }
  });

  test("the strip is at the same place relative to the grid, with white around the code", () => {
    PALETTE_8.forEach((color, i) => {
      expect(at(image, STRIP.x + ((i + 0.5) * STRIP.width) / 8, STRIP.y + STRIP.height / 2)).toBe(color.join());
    });
    // White between the strip and the grid, and in the quiet zone on the other three sides.
    const quiet = (2 * GRID.side) / modules;
    for (let t = 0.1; t < 0.9; t += 0.05) {
      for (const [u, v] of [[t, 0.1], [GRID.x - quiet / 2, t], [GRID.x + GRID.side + quiet / 2, t], [t, GRID.y + GRID.side + quiet / 2]]) {
        expect(at(image, u, v)).toBe("255,255,255");
      }
    }
  });

  test("has no corner markers: the image ends before their places", () => {
    // Where a marker would be, a small code shows white and a large one is not shown at all.
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const shown = u >= image.box.left && u < image.box.right && v >= image.box.top && v < image.box.bottom;
      if (shown) expect(at(image, u, v)).toBe("255,255,255");
    }
  });

  test("states its size", () => {
    expect(image.modules).toBe(modules);
  });

  test("a module is at least 8 pixels", () => {
    expect(image.unit * side).toBeGreaterThanOrEqual(MIN_MODULE_PIXELS);
  });
});

test("the grid takes at least 90% of the width of a code of 121 squares", () => {
  const image = codeOf(3000, "M");
  expect(image.modules).toBe(121);
  expect((GRID.side * image.unit) / image.width).toBeGreaterThanOrEqual(0.9);
});
