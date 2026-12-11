import { describe, expect, test } from "vitest";
import { readChannels } from "../lib/color-qr/channels";
import { encode } from "../lib/color-qr/encode";
import { locateByFinders } from "../lib/color-qr/locate";
import { pack } from "../lib/color-qr/payload";
import { legacyCode, plain, randomBytes } from "./helpers";
import { curved, photograph, TILTED } from "./photo";

/** The largest distance between a found corner and the true one, as a share of the code's width in the photo. */
function drift(found: ReadonlyArray<{ x: number; y: number }>, truth: ReadonlyArray<{ x: number; y: number }>) {
  const width = Math.hypot(truth[1].x - truth[0].x, truth[1].y - truth[0].y);
  return Math.max(...found.map((p, i) => Math.hypot(p.x - truth[i].x, p.y - truth[i].y))) / width;
}

describe("locating a code by its finder patterns", () => {
  for (const bytes of [500, 1500, 3000]) {
    test(`${bytes} bytes, tilted`, async () => {
      const code = encode(await pack({ data: randomBytes(bytes, 3) }));
      const { image } = photograph(code, { blur: 1, noise: 8 });
      const found = await locateByFinders(image);
      expect(found).toBeDefined();
      expect(drift(found!, TILTED)).toBeLessThan(0.01);
    });
  }

  test("the channels are read from the corners it gives", async () => {
    const data = randomBytes(1500, 6);
    const code = encode(await pack({ data }));
    const { image } = photograph(code, { blur: 1, noise: 8 });
    const { content } = await readChannels(image, (await locateByFinders(image))!);
    expect(plain(content!).data).toEqual(data);
  });

  test("an earlier code is located without using its corner markers", async () => {
    const { image } = photograph(legacyCode(randomBytes(1500, 8)), { blur: 1, noise: 8 });
    const found = await locateByFinders(image);
    expect(drift(found!, TILTED)).toBeLessThan(0.01);
  });

  test("a curved screen", async () => {
    const code = encode(await pack({ data: randomBytes(1500, 4) }));
    const { image } = photograph(code, { bend: curved(14), blur: 1, noise: 8 });
    const found = await locateByFinders(image);
    expect(drift(found!, TILTED)).toBeLessThan(0.02);
  });

  test("a picture with no code", async () => {
    const white = { data: new Uint8ClampedArray(400 * 400 * 4).fill(200), width: 400, height: 400 };
    expect(await locateByFinders(white)).toBeUndefined();
  });
});
