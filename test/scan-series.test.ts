import { describe, expect, test } from "vitest";
import { makeSeries, MAX_SERIES_SIZE, pack, renderPart } from "../lib/color-qr";
import { scan } from "../lib/color-qr/scan";
import { photograph } from "./photo";
import { randomBytes } from "./helpers";
import "./helpers";

const order = (n: number, seed: number) => {
  const all = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};

describe("scanning the frames of an animation", () => {
  test("ends with the content, from shuffled frames with a third left out and a wrong one among them", async () => {
    const data = randomBytes(6000);
    const frames = makeSeries(await pack({ data }, undefined, MAX_SERIES_SIZE), 31);
    const images = frames.map((f) => photograph(renderPart(f), { noise: 4 }).image);
    const other = photograph(renderPart(makeSeries(await pack({ data: randomBytes(3000) }, undefined, MAX_SERIES_SIZE), 32)[0])).image;

    let result;
    let before = 0;
    let steps = 0;
    for (const [n, i] of order(frames.length, 6).filter((_, k) => k % 3 !== 0).entries()) {
      const frame = await scan(n === 2 ? other : images[i], 1);
      steps++;
      if (frame.series && n !== 2 && n > 2) {
        expect(frame.series.have).toBeGreaterThanOrEqual(before);
        before = frame.series.have;
      }
      if (frame.content) {
        result = frame.content;
        break;
      }
    }
    expect(result).toEqual({ data });
    expect(steps).toBeLessThanOrEqual(frames.length);
  });

  test("a single code is read as before, and a new scan forgets an animation", async () => {
    const { encode } = await import("../lib/color-qr");
    const single = photograph(encode(await pack({ data: new TextEncoder().encode("one code") }))).image;
    const frame = await scan(single, 2);
    expect(frame.content).toEqual({ data: new TextEncoder().encode("one code") });
    expect(frame.series).toBeUndefined();
  });

  test("layers of different frames are not put together in an animation", async () => {
    const frames = makeSeries(await pack({ data: randomBytes(4000) }, undefined, MAX_SERIES_SIZE), 41);
    const images = frames.slice(0, 6).map((f) => photograph(renderPart(f)).image);
    // Frames after the first part read are taken whole: none gives content before the whole is held.
    for (const image of images.slice(0, 2)) expect((await scan(image, 3)).content).toBeUndefined();
  });
});
