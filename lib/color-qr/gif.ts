// A GIF writer for pictures made of the 8 colors of the code. GIF holds a palette, so the
// colors stay exactly as drawn, and every browser and gallery plays it.

import type { Pixels } from "../vision/layout";
import { PALETTE_8 } from "./palette";

const MIN_CODE = 3;

/** The index of every pixel in the palette. A color that is not in it takes the nearest. */
function indexed({ data, width, height }: Pixels): Uint8Array {
  const out = new Uint8Array(width * height);
  const known = new Map<number, number>();
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let index = known.get(key);
    if (index === undefined) {
      let best = Infinity;
      index = 0;
      PALETTE_8.forEach((c, k) => {
        const d = (c[0] - data[i]) ** 2 + (c[1] - data[i + 1]) ** 2 + (c[2] - data[i + 2]) ** 2;
        if (d < best) [best, index] = [d, k];
      });
      known.set(key, index);
    }
    out[p] = index;
  }
  return out;
}

/** Lempel-Ziv-Welch as the GIF format has it, with codes growing from 4 to 12 bits. */
function compress(pixels: Uint8Array): Uint8Array {
  const clear = 1 << MIN_CODE;
  const end = clear + 1;
  const out: number[] = [];
  let bits = 0;
  let count = 0;
  const emit = (code: number, size: number) => {
    bits |= code << count;
    count += size;
    while (count >= 8) {
      out.push(bits & 255);
      bits >>>= 8;
      count -= 8;
    }
  };

  // The table: for a code and a next index, the code of the pair, or -1.
  const table = new Int16Array(4096 * 8).fill(-1);
  let size = MIN_CODE + 1;
  let next = end + 1;
  emit(clear, size);
  let code = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const found = table[code * 8 + k];
    if (found >= 0) {
      code = found;
      continue;
    }
    emit(code, size);
    if (next === 4096) {
      emit(clear, size);
      table.fill(-1);
      next = end + 1;
      size = MIN_CODE + 1;
    } else {
      if (next >= 1 << size) size++;
      table[code * 8 + k] = next++;
    }
    code = k;
  }
  emit(code, size);
  emit(end, size);
  if (count > 0) out.push(bits & 255);
  return Uint8Array.from(out);
}

/**
 * A GIF of `count` frames, each made by `frame` when its turn comes so that they are not all
 * held at once, shown `delay` hundredths of a second each, repeating without end. Gives way to
 * the page between frames, as the work takes a while.
 */
export async function writeGif(
  count: number,
  frame: (index: number) => Pixels,
  delay: number,
  progress?: (done: number) => void,
): Promise<Uint8Array> {
  const first = frame(0);
  const { width, height } = first;
  const chunks: number[] = [];
  const word = (n: number) => chunks.push(n & 255, (n >> 8) & 255);
  chunks.push(...Array.from("GIF89a", (c) => c.charCodeAt(0)));
  word(width);
  word(height);
  // A global palette of 8 colors.
  chunks.push(0x80 | 0x70 | (MIN_CODE - 1), 0, 0);
  for (const c of PALETTE_8) chunks.push(c[0], c[1], c[2]);
  // Repeat without end.
  chunks.push(0x21, 0xff, 11, ...Array.from("NETSCAPE2.0", (c) => c.charCodeAt(0)), 3, 1, 0, 0, 0);

  const parts: Uint8Array[] = [Uint8Array.from(chunks)];
  for (let n = 0; n < count; n++) {
    const head: number[] = [0x21, 0xf9, 4, 0x04];
    head.push(delay & 255, (delay >> 8) & 255, 0, 0);
    head.push(0x2c, 0, 0, 0, 0, width & 255, width >> 8, height & 255, height >> 8, 0, MIN_CODE);
    const packed = compress(indexed(n === 0 ? first : frame(n)));
    const body: number[] = [];
    for (let i = 0; i < packed.length; i += 255) {
      const piece = packed.subarray(i, i + 255);
      body.push(piece.length, ...piece);
    }
    body.push(0);
    parts.push(Uint8Array.from(head), Uint8Array.from(body));
    progress?.(n + 1);
    await new Promise((resolve) => setTimeout(resolve));
  }
  parts.push(Uint8Array.of(0x3b));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => (out.set(p, at), at + p.length), 0);
  return out;
}
