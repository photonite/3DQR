// Synthetic photos of a generated image.

import { MARGIN_PIXELS, UNIT_PIXELS, type Box, type Pixels, type Point } from "../lib/vision/layout";
import { homography, type Corners } from "../lib/vision/sampling";
import { randomBytes } from "./helpers";

export interface Shot {
  /** Where the marker centers land in a flat photo. */
  to?: Corners;
  /** Extra displacement in photo pixels, as from a curved screen. */
  bend?: (u: number, v: number) => Point;
  blur?: number;
  /** Per channel gain and offset. */
  cast?: [number, number][];
  noise?: number;
}

export const TILTED: Corners = [{ x: 220, y: 130 }, { x: 1350, y: 210 }, { x: 1440, y: 1300 }, { x: 120, y: 1250 }];
const WIDTH = 1600;
const HEIGHT = 1500;

/** A screen curved around a vertical axis: rows bow, and the middle is shifted. */
export const curved = (pixels: number) => (u: number, v: number) => ({
  x: pixels * 0.5 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v),
  y: pixels * Math.sin(Math.PI * u) * (1 - v),
});

/** A generated image, and what it shows of the chart if that is not all of it with its margin. */
export type Photographed = Pixels & { box?: Box; unit?: number };

export function photograph(image: Photographed, { to = TILTED, bend, blur = 0, cast, noise = 0 }: Shot = {}) {
  let exact: Corners;
  if (image.box && image.unit) {
    // Where the chart's four marker positions fall in the image, outside it if need be.
    const at = (u: number, v: number) => ({ x: (u - image.box!.left) * image.unit!, y: (v - image.box!.top) * image.unit! });
    exact = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  } else {
    const near = (image.width * MARGIN_PIXELS) / (UNIT_PIXELS + 2 * MARGIN_PIXELS);
    const far = image.width - near;
    exact = [{ x: near, y: near }, { x: far, y: near }, { x: far, y: far }, { x: near, y: far }];
  }
  const unit: Corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  const toUnit = homography(to, unit);
  const back = homography(to, exact);

  let data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(60);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const { x: u, y: v } = toUnit({ x: x + 0.5, y: y + 0.5 });
      const inside = u > 0 && u < 1 && v > 0 && v < 1;
      const shift = inside && bend ? bend(u, v) : { x: 0, y: 0 };
      const p = back({ x: x + 0.5 - shift.x, y: y + 0.5 - shift.y });
      const cx = Math.floor(p.x);
      const cy = Math.floor(p.y);
      if (cx < 0 || cy < 0 || cx >= image.width || cy >= image.height) continue;
      const from = (cy * image.width + cx) * 4;
      data.set(image.data.subarray(from, from + 4), (y * WIDTH + x) * 4);
    }
  }
  if (blur) {
    for (const [sx, sy] of [[1, 0], [0, 1]]) {
      const next = new Uint8ClampedArray(data.length).fill(255);
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0;
            for (let k = -blur; k <= blur; k++) {
              const px = Math.min(WIDTH - 1, Math.max(0, x + k * sx));
              const py = Math.min(HEIGHT - 1, Math.max(0, y + k * sy));
              sum += data[(py * WIDTH + px) * 4 + c];
            }
            next[(y * WIDTH + x) * 4 + c] = sum / (2 * blur + 1);
          }
        }
      }
      data = next;
    }
  }
  if (cast || noise) {
    const random = randomBytes(WIDTH * HEIGHT, 3);
    for (let i = 0; i < data.length; i += 4) {
      const grain = ((random[i / 4] - 128) / 128) * noise;
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c] * (cast?.[c][0] ?? 1) + (cast?.[c][1] ?? 0) + grain;
    }
  }
  return { image: { data, width: WIDTH, height: HEIGHT }, corners: to };
}
