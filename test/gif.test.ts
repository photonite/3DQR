import { describe, expect, test } from "vitest";
import { PALETTE_8, encode, pack, writeGif } from "../lib/color-qr";
import type { Pixels } from "../lib/vision/layout";
import { randomBytes } from "./helpers";

/** What a GIF holds, read by the rules of the format and nothing of ours. */
function readGif(file: Uint8Array) {
  expect(String.fromCharCode(...file.subarray(0, 6))).toBe("GIF89a");
  const view = new DataView(file.buffer, file.byteOffset, file.length);
  const width = view.getUint16(6, true);
  const height = view.getUint16(8, true);
  const palette: number[][] = [];
  let at = 13;
  for (let i = 0; i < 1 << ((file[10] & 7) + 1); i++, at += 3) palette.push([file[at], file[at + 1], file[at + 2]]);
  const frames: { pixels: Uint8Array; delay: number }[] = [];
  let loops = false;
  let delay = 0;
  while (file[at] !== 0x3b) {
    if (file[at] === 0x21) {
      const label = file[at + 1];
      if (label === 0xf9) delay = view.getUint16(at + 4, true);
      if (label === 0xff) loops = String.fromCharCode(...file.subarray(at + 3, at + 14)) === "NETSCAPE2.0";
      at += 2;
      while (file[at]) at += file[at] + 1;
      at++;
    } else if (file[at] === 0x2c) {
      const min = file[at + 10];
      at += 11;
      const packed: number[] = [];
      while (file[at]) {
        packed.push(...file.subarray(at + 1, at + 1 + file[at]));
        at += file[at] + 1;
      }
      at++;
      frames.push({ pixels: lzwRead(Uint8Array.from(packed), min, width * height), delay });
    } else throw new Error(`unexpected byte ${file[at]} at ${at}`);
  }
  return { width, height, palette, frames, loops };
}

function lzwRead(data: Uint8Array, min: number, count: number): Uint8Array {
  const clear = 1 << min;
  const end = clear + 1;
  const out = new Uint8Array(count);
  let n = 0;
  let table: number[][] = [];
  const reset = () => (table = Array.from({ length: end + 1 }, (_, i) => (i < clear ? [i] : [])));
  reset();
  let size = min + 1;
  let bit = 0;
  let previous: number[] | undefined;
  for (;;) {
    let code = 0;
    for (let i = 0; i < size; i++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << i;
    if (code === clear) {
      reset();
      size = min + 1;
      previous = undefined;
      continue;
    }
    if (code === end) break;
    let entry: number[];
    if (code < table.length) entry = table[code];
    else if (previous) entry = [...previous, previous[0]];
    else throw new Error("bad code");
    for (const v of entry) out[n++] = v;
    if (previous && table.length < 4096) table.push([...previous, entry[0]]);
    if (table.length === 1 << size && size < 12) size++;
    previous = entry;
  }
  expect(n).toBe(count);
  return out;
}

const picture = (width: number, height: number, seed: number): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  let s = seed;
  for (let i = 0; i < width * height; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    // Runs, as a code has them, with some noise.
    const color = PALETTE_8[((s >> 16) % 3 === 0 ? s >> 8 : i >> 4) & 7];
    data.set([...color, 255], i * 4);
  }
  return { data, width, height };
};

const indexes = ({ data, width, height }: Pixels) =>
  Uint8Array.from({ length: width * height }, (_, p) => PALETTE_8.findIndex((c) => c[0] === data[p * 4] && c[1] === data[p * 4 + 1] && c[2] === data[p * 4 + 2]));

describe("the GIF", () => {
  test("holds every frame exactly, repeats, and has the delay", async () => {
    const frames = [picture(60, 40, 1), picture(60, 40, 2), picture(60, 40, 3)];
    const gif = readGif(await writeGif(frames.length, (i) => frames[i], 20));
    expect(gif.loops).toBe(true);
    expect(gif.palette).toEqual(PALETTE_8.map((c) => [...c]));
    expect(gif.frames).toHaveLength(3);
    gif.frames.forEach((f, i) => {
      expect(f.delay).toBe(20);
      expect(f.pixels).toEqual(indexes(frames[i]));
    });
  });

  test("holds a whole code, which needs the table to be cleared", async () => {
    const code = encode(await pack({ data: randomBytes(3000) }));
    const gif = readGif(await writeGif(1, () => code, 20));
    expect(gif.width).toBe(code.width);
    expect(gif.frames[0].pixels).toEqual(indexes(code));
  });

  test("reports each frame done", async () => {
    const seen: number[] = [];
    await writeGif(2, (i) => picture(8, 8, i), 20, (n) => seen.push(n));
    expect(seen).toEqual([1, 2]);
  });
});
