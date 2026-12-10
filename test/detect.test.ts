import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { detectMarkers, encode, findCandidates, maxDataSize, readFromCorners } from "../lib/color-qr";
import type { Pixels, Point } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";
import { randomBytes } from "./helpers";
import { curved, photograph, type Shot } from "./photo";

/** A square code of side 900 pixels in the middle of the photo, turned by an angle. */
function turned(degrees: number, side = 900): Corners {
  const a = (degrees * Math.PI) / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({
    x: 800 + (side / 2) * (x * Math.cos(a) - y * Math.sin(a)),
    y: 750 + (side / 2) * (x * Math.sin(a) + y * Math.cos(a)),
  })) as unknown as Corners;
}

/** Calls `paint` for every pixel; a returned gray level replaces the pixel. */
function repaint({ data, width, height }: Pixels, paint: (x: number, y: number, p: number) => number | undefined) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = paint(x, y, (y * width + x) * 4);
      if (value !== undefined) data.fill(value, (y * width + x) * 4, (y * width + x) * 4 + 3);
    }
  }
}

function expectCorners(found: Corners | undefined, expected: readonly Point[]) {
  expect(found).toBeDefined();
  found!.forEach((p, i) => expect(Math.hypot(p.x - expected[i].x, p.y - expected[i].y)).toBeLessThan(6));
}

const data = (bytes: number) => randomBytes(bytes, bytes + 7);
// Random bytes do not compress, so they are stored as they are.
const codeOf = (bytes: Uint8Array) => encode({ flags: 0, stored: bytes, size: bytes.length });
const shoot = (bytes: number, shot: Shot) => photograph(codeOf(data(bytes)), shot);

describe("finding the corner markers", () => {
  it("finds them in a tilted photo, and the data can be read from them", async () => {
    const { image, corners } = shoot(300, { bend: curved(18) });
    const found = detectMarkers(image);
    expect(found).toBeDefined();
    expect(await readFromCorners(image, found!)).toEqual({ data: data(300) });
    expectCorners(found, corners);
  });

  // The smallest code has little color on the sides its finder patterns take up.
  it.each([0, 100, 200, 300])("finds them on a curved 21 module code turned by %i degrees", (degrees) => {
    const { image, corners } = shoot(10, { to: turned(degrees, 800), bend: curved(10), noise: 8 });
    expectCorners(detectMarkers(image), corners);
  });

  it.each([0, 20, 45, 70, 90, 135, 180, 225, 270, 315])("finds them in order when turned by %i degrees", (degrees) => {
    const { image, corners } = shoot(100, { to: turned(degrees) });
    expectCorners(detectMarkers(image), corners);
  });

  // Every size from 21 to 97 modules.
  it.each(Array.from({ length: 20 }, (_, i) => 21 + 4 * i))("finds them on a code of %i modules at several angles", (modules) => {
    // The smallest payload that needs this size at level M.
    let bytes = 1;
    while (encodeModules(bytes)! < modules) bytes++;
    expect(encodeModules(bytes)).toBe(modules);
    for (const degrees of [8, 130, 255]) {
      const { image, corners } = shoot(bytes, { to: turned(degrees, 1000), blur: 1 });
      expectCorners(detectMarkers(image), corners);
    }
  }, 60_000);

  it("finds them under a color cast and uneven light", () => {
    const { image, corners } = shoot(100, { cast: [[0.95, 10], [0.85, 5], [0.65, 0]], noise: 10 });
    repaint(image, (x, y, p) => {
      for (let c = 0; c < 3; c++) image.data[p + c] *= 0.45 + (0.55 * (x + y)) / (image.width + image.height);
      return undefined;
    });
    expectCorners(detectMarkers(image), corners);
  });

  it("finds them among dark objects that look like markers", () => {
    const { image, corners } = shoot(100, { to: turned(5, 800) });
    // A light wall with marker-sized dark squares, and a dark bar like a screen edge.
    repaint(image, (x, y, p) => {
      if (image.data[p] !== 60 || image.data[p + 1] !== 60) return undefined;
      if (y > 1260 && y < 1330) return 15;
      return x % 160 < 32 && y % 170 < 32 ? 20 : 205;
    });
    expect(findCandidates(image).length).toBeGreaterThan(20);
    expectCorners(detectMarkers(image), corners);
  });
});

describe("photos without a whole code", () => {
  it("reports nothing for marker-like squares without a color strip", () => {
    const { image } = shoot(100, {});
    repaint(image, (x, y) => (x % 160 < 32 && y % 170 < 32 ? 20 : 225));
    expect(detectMarkers(image)).toBeUndefined();
  });

  describe.each([21, 25, 100, 600])("with %i bytes of data", (bytes) => {
    it.each([0, 1, 2, 3])("reports nothing when marker %i is covered", (marker) => {
      const { image, corners } = shoot(bytes, { to: turned(0, 1000) });
      const { x, y } = corners[marker];
      // The white of the margin, so that nothing else changes.
      repaint(image, (px, py) => (Math.abs(px - x) < 25 && Math.abs(py - y) < 25 ? 255 : undefined));
      expect(detectMarkers(image)).toBeUndefined();
    });
  });

  it("reports nothing when a marker is outside the picture", () => {
    const to = turned(0, 1000).map((p) => ({ x: p.x - 320, y: p.y })) as unknown as Corners;
    expect(detectMarkers(shoot(100, { to }).image)).toBeUndefined();
  });
});

function encodeModules(bytes: number): number | undefined {
  if (bytes > maxDataSize("M")) return undefined;
  const per = Math.ceil((bytes + 10) / 3);
  return QRCode.create([{ data: new Uint8Array(per), mode: "byte" }], { errorCorrectionLevel: "M" }).modules.size;
}
