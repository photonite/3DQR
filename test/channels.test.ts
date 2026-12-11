import { describe, expect, test } from "vitest";
import { noLayers, readChannels } from "../lib/color-qr/channels";
import { locateByFinders } from "../lib/color-qr/locate";
import { encode } from "../lib/color-qr/encode";
import { pack } from "../lib/color-qr/payload";
import { GRID, type Pixels } from "../lib/vision/layout";
import { homography, UNIT_CORNERS } from "../lib/vision/sampling";
import { plain, randomBytes } from "./helpers";
import { photograph, type Shot } from "./photo";

/** A camera whose channels pick up their neighbors' colors, with a cast. */
const BLEED = [
  [0.78, 0.14, 0.04, 8],
  [0.12, 0.7, 0.16, 12],
  [0.04, 0.24, 0.72, 20],
];

function bleed(image: Pixels): Pixels {
  const data = new Uint8ClampedArray(image.data);
  for (let i = 0; i < data.length; i += 4) {
    const seen = [data[i], data[i + 1], data[i + 2], 1];
    for (let c = 0; c < 3; c++) data[i + c] = BLEED[c].reduce((sum, weight, k) => sum + weight * seen[k], 0);
  }
  return { ...image, data };
}

async function shot(content: Uint8Array, options: Shot = { blur: 1, noise: 8 }) {
  const image = bleed(photograph(encode(await pack({ data: content })), options).image);
  return { image, corners: (await locateByFinders(image))! };
}

/** The same picture with one channel of the squares flat, so that its layer cannot be read. The strip is left. */
function without({ image, corners }: Awaited<ReturnType<typeof shot>>, channel: number) {
  const data = new Uint8ClampedArray(image.data);
  const toChart = homography(corners, UNIT_CORNERS);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const p = toChart({ x, y });
      if (p.x > GRID.x && p.x < GRID.x + GRID.side && p.y > GRID.y && p.y < GRID.y + GRID.side) {
        data[(y * image.width + x) * 4 + channel] = 128;
      }
    }
  }
  return { image: { ...image, data }, corners };
}

const RED = 0, GREEN = 1;

describe("reading by channels", () => {
  // About 53, 85 and 121 squares per side.
  test.each([500, 1500, 3000])("a photo with mixed channels, %i bytes", async (bytes) => {
    const { image, corners } = await shot(randomBytes(bytes));
    const { content, read } = await readChannels(image, corners);
    expect(read).toBe(3);
    expect(plain(content!).data).toEqual(randomBytes(bytes));
  });

  test("a picture too blurred gives no content", async () => {
    const { image, corners } = await shot(randomBytes(3000), { blur: 1, noise: 8 });
    const flat = without({ image, corners }, RED);
    const blurred = await readChannels(without(flat, GREEN).image, corners);
    expect(blurred.content).toBeUndefined();
  });

  test("layers read in different pictures make the content", async () => {
    const clean = await shot(randomBytes(500));
    const held = noLayers();
    // Layer 1 is in the red channel, layer 2 in the green one.
    expect((await readChannels(without(clean, RED).image, clean.corners, held)).content).toBeUndefined();
    expect(held.filter(Boolean)).toHaveLength(1);
    const second = await readChannels(without(clean, GREEN).image, clean.corners, held);
    expect(second.content).toBeUndefined();
    expect(held.filter(Boolean)).toHaveLength(2);
    const third = await readChannels(without(clean, 2).image, clean.corners, held);
    expect(plain(third.content!).data).toEqual(randomBytes(500));
    expect(held.filter(Boolean)).toHaveLength(0);
  });

  test("layers of another code are not mixed in", async () => {
    const first = await shot(randomBytes(500, 1));
    const next = await shot(randomBytes(500, 2));
    const held = noLayers();
    await readChannels(without(first, GREEN).image, first.corners, held);
    expect(held.filter(Boolean)).toHaveLength(2);
    // Only the layer that was missing is readable in the new code: nothing may come of it.
    const mixed = await readChannels(without(next, RED).image, next.corners, held);
    expect(mixed.content).toBeUndefined();
    const whole = await readChannels(next.image, next.corners, held);
    expect(plain(whole.content!).data).toEqual(randomBytes(500, 2));
  });
});
