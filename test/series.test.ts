import { describe, expect, test } from "vitest";
import { BLOCK_SIZE, Collector, crc32, decode, makeSeries, MAX_SERIES_SIZE, pack, renderPart, SERIES_MODULES, unpack, unpackRead } from "../lib/color-qr";
import { FLAG_PART } from "../lib/color-qr";
import { readChannels } from "../lib/color-qr/channels";
import { locateByFinders } from "../lib/color-qr";
import { photograph } from "./photo";
import { randomBytes, throughPNG } from "./helpers";
import "./helpers";

const packed = (size: number, flags = 0) => ({ flags, stored: randomBytes(size), size });

/** Feeds frames in this order and returns what the collector ends with. */
function feed(frames: Uint8Array[], order: number[]) {
  const collector = new Collector();
  let last;
  for (const i of order) {
    const result = collector.add(frames[i]);
    if (!last?.done) last = result;
  }
  // The result that completed the series, if any did.
  return { collector, last };
}

const shuffled = (n: number, seed = 1) => {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};

describe("a series", () => {
  test("is rebuilt from its frames in any order", () => {
    const content = packed(5000, 3);
    const frames = makeSeries(content, 77);
    const { last } = feed(frames, shuffled(frames.length));
    expect(last?.done?.flags).toBe(3);
    expect(last?.done?.stored).toEqual(content.stored);
  });

  test("is rebuilt with a third of the frames missing, and repeats", () => {
    const content = packed(20000);
    const frames = makeSeries(content, 5);
    const order = shuffled(frames.length, 9).filter((_, i) => i % 3 !== 0);
    const { last } = feed(frames, [...order, ...order]);
    expect(last?.done?.stored).toEqual(content.stored);
  });

  test.each([1, 5, 20, 60])("needs few frames more than %i blocks", (blocks) => {
    const content = packed(blocks * BLOCK_SIZE - 10);
    const frames = makeSeries(content, 11 + blocks);
    let worst = 0;
    for (let trial = 0; trial < 20; trial++) {
      const collector = new Collector();
      let used = 0;
      for (const i of shuffled(frames.length, trial + 3)) {
        used++;
        if (collector.add(frames[i])?.done) break;
      }
      worst = Math.max(worst, used);
    }
    // A single block needs one frame; the rest need the blocks and a few more.
    expect(worst).toBeLessThanOrEqual(blocks + 8);
  });

  test("keeps only checked content: a damaged frame is not used", () => {
    const content = packed(4000);
    const frames = makeSeries(content, 3);
    const bad = frames[0].slice();
    bad[40] ^= 0xff;
    // The damaged block would give other content, which the check of the whole refuses.
    const collector = new Collector();
    collector.add(bad);
    let done;
    for (const f of frames.slice(1)) done = collector.add(f)?.done ?? done;
    expect(done === undefined || done.stored.every((b, i) => b === content.stored[i])).toBe(true);
  });

  test("a frame of another series starts the collection again", () => {
    const first = makeSeries(packed(3000), 1);
    const second = packed(3000);
    const other = makeSeries(second, 2);
    const collector = new Collector();
    first.slice(0, 4).forEach((f) => collector.add(f));
    expect(collector.progress?.have).toBeGreaterThan(1);
    collector.add(other[0]);
    expect(collector.progress?.have).toBe(1);
    let done;
    for (const f of other) done = collector.add(f)?.done ?? done;
    expect(done?.stored).toEqual(second.stored);
  });

  test("progress only goes forward within a series", () => {
    const frames = makeSeries(packed(8000), 8);
    const collector = new Collector();
    let before = 0;
    for (const i of shuffled(frames.length)) {
      const have = collector.add(frames[i])?.have ?? 0;
      expect(have).toBeGreaterThanOrEqual(before);
      before = have;
    }
  });

  test("a round has about twice the blocks in frames", () => {
    expect(makeSeries(packed(BLOCK_SIZE * 10), 1).length).toBe(26);
  });

  test("the most it takes is set", () => {
    expect(() => makeSeries(packed(MAX_SERIES_SIZE + 5000))).toThrow("too large");
  });
});

describe("a frame of a series", () => {
  test("is a code of 85 squares that reads back as a part, even photographed", async () => {
    const content = packed(3000);
    const [part] = makeSeries(content, 4);
    const code = renderPart(part);
    expect(code.modules).toBe(SERIES_MODULES);
    // Read as a whole, it says what it is.
    await expect(decode(throughPNG(code))).rejects.toThrow("frame of an animation");
    // And the layers give the part.
    const { image } = photograph(code);
    const corners = await locateByFinders(image);
    const { content: read } = await readChannels(image, corners!);
    expect(read && "part" in read ? read.part : undefined).toEqual(part);
  });

  test("a single code is still read as content", async () => {
    const { encode } = await import("../lib/color-qr");
    const single = await pack({ data: new TextEncoder().encode("hello") });
    expect(await decode(throughPNG(encode(single)))).toEqual({ data: new TextEncoder().encode("hello") });
    expect(crc32(single.stored)).toBeTypeOf("number");
  });

  test("a part with other flags is not understood", async () => {
    await expect(unpackRead({ flags: FLAG_PART | 1, stored: new Uint8Array(3) })).rejects.toThrow("option");
    await expect(unpack({ flags: FLAG_PART, stored: new Uint8Array(3) })).rejects.toThrow("animation");
  });
});

describe("the limits", () => {
  test("a single code keeps its limit, an animation takes more", async () => {
    const data = randomBytes(50_000);
    await expect(pack({ data })).rejects.toThrow("10000 bytes");
    const big = await pack({ data }, undefined, MAX_SERIES_SIZE);
    expect(big.size).toBe(50_000);
    await expect(pack({ data: randomBytes(MAX_SERIES_SIZE + 1) }, undefined, MAX_SERIES_SIZE)).rejects.toThrow("100000 bytes");
  });

  test("a whole series comes back as content, with its name, and locked with a password", async () => {
    const data = randomBytes(30_000);
    const packedFile = await pack({ data, name: "big.bin" }, undefined, MAX_SERIES_SIZE);
    const frames = makeSeries(packedFile, 21);
    const { last } = feed(frames, shuffled(frames.length, 4));
    const read = await unpack({ ...last!.done!, limit: MAX_SERIES_SIZE });
    expect(read).toEqual({ data, name: "big.bin" });

    const locked = await pack({ data }, "secret", MAX_SERIES_SIZE);
    const again = feed(makeSeries(locked, 22), shuffled(makeSeries(locked, 22).length, 5)).last!.done!;
    const outcome = await unpack({ ...again, limit: MAX_SERIES_SIZE });
    expect("locked" in outcome).toBe(true);
    const { unlock } = await import("../lib/color-qr");
    expect((await unlock((outcome as { locked: { flags: number; stored: Uint8Array; limit?: number } }).locked, "secret")).data).toEqual(data);
  });
});
