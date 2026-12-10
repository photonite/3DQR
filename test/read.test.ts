import { describe, expect, test } from "vitest";
import { encode, readFromCorners } from "../lib/color-qr";
import { GRID } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";
import { randomBytes } from "./helpers";
import { curved, photograph, TILTED, type Shot } from "./photo";

/** Byte capacity of one QR layer at level M, by version. */
const CAPACITY = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666];
const dataFor = (modules: number) => randomBytes(CAPACITY[(modules - 21) / 4] * 3 - 10, modules);
// Random bytes do not compress, so they are stored as they are.
const codeOf = (data: Uint8Array) => encode({ flags: 0, stored: data, size: data.length });
/** Photo pixels per module of a tilted shot, roughly. */
const modulePixels = (modules: number) => (1150 * GRID.side) / modules;
const CAST: [number, number][] = [[0.55, 70], [0.5, 20], [0.45, 10]];

async function read(modules: number, shot: Shot, clicked: Corners = shot.to ?? TILTED) {
  const data = dataFor(modules);
  const image = codeOf(data);
  const { image: photo } = photograph(image, shot);
  return { data, result: readFromCorners(photo, clicked) };
}

async function expectRead(modules: number, shot: Shot, clicked?: Corners) {
  const { data, result } = await read(modules, shot, clicked);
  expect(await result).toEqual({ data });
}

describe("finds the code size", () => {
  test.each(CAPACITY.map((_, i) => 21 + 4 * i))("%i modules, tilted", (modules) => expectRead(modules, {}), 30_000);
});

describe("photos", () => {
  // The screen measured from a real photo bends about 9 of these pixels; test twice that.
  test.each([25, 33, 41, 49, 57])("tilted and curved, %i modules", (modules) =>
    expectRead(modules, { bend: curved(18), blur: 1, noise: 8 }), 60_000);

  test.each([25, 57])("color cast, %i modules", (modules) => expectRead(modules, { cast: CAST, blur: 1 }), 60_000);

  test("markers marked off center", () => {
    const off = TILTED.map((p, i) => ({ x: p.x + [9, -8, 7, -9][i], y: p.y + [-7, 9, 8, -8][i] })) as unknown as Corners;
    return expectRead(57, {}, off);
  }, 30_000);

  test("straight photo", () => {
    const straight: Corners = [{ x: 200, y: 150 }, { x: 1400, y: 150 }, { x: 1400, y: 1350 }, { x: 200, y: 1350 }];
    return expectRead(41, { to: straight });
  }, 30_000);

  test("wrong marker positions are rejected", async () => {
    const wrong: Corners = [{ x: 500, y: 500 }, { x: 900, y: 520 }, { x: 880, y: 900 }, { x: 510, y: 880 }];
    const { result } = await read(41, {}, wrong);
    await expect(result).rejects.toMatchObject({ code: "UNREADABLE" });
  }, 60_000);

  test("markers in the wrong order are rejected", async () => {
    const [a, b, c, d] = TILTED;
    const { result } = await read(41, {}, [b, c, d, a]);
    await expect(result).rejects.toMatchObject({ code: "UNREADABLE" });
  }, 60_000);

  test("collinear positions are rejected", async () => {
    const line: Corners = [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 4 }];
    const { result } = await read(25, {}, line);
    await expect(result).rejects.toMatchObject({ code: "UNREADABLE" });
  });

  test("too much blur gives an error and no data", async () => {
    const { result } = await read(57, { blur: 14 });
    await expect(result).rejects.toMatchObject({ code: "UNREADABLE" });
  }, 60_000);
});

describe("limited effort", () => {
  test.each([25, 57])("still reads a curved code of %i modules", async (modules) => {
    const data = dataFor(modules);
    const { image: photo } = photograph(codeOf(data), { bend: curved(18), blur: 1, noise: 8 });
    expect(await readFromCorners(photo, TILTED, { sizes: 2 })).toEqual({ data });
  }, 30_000);
});
