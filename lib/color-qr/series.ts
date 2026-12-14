// Content too large for one code, as a series of codes. Every code carries the exclusive or of
// some blocks of the content, chosen by its seed, so that any set of codes a little larger than the
// content rebuilds it, in any order, however often one is read.

import { ColorQRError, crc32, HEADER_SIZE } from "./format";
import { MAX_SERIES_SIZE, type Packed } from "./payload";

/** Bytes a code of 85 squares per side holds in one layer, at level M. */
const LAYER_BYTES = 504;
/** Squares per side of every code of a series. */
export const SERIES_MODULES = 85;
/** The part header: series id, length of the whole, flags, block size, seed, CRC of the whole. */
export const PART_HEADER = 17;
/** Bytes of content in one code. */
export const BLOCK_SIZE = LAYER_BYTES * 3 - HEADER_SIZE - PART_HEADER;
/** What a series may store: the content before compression plus what packing adds, in blocks. */
const MOST_BLOCKS = Math.ceil((MAX_SERIES_SIZE + 400) / BLOCK_SIZE);

/** Codes in one round of the animation, for this many blocks. */
export const framesFor = (blocks: number) => 2 * blocks + 6;

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Which blocks the code of this seed adds up: each with a chance of a half, and at least one. */
function chosen(id: number, seed: number, blocks: number): Uint8Array {
  const random = mulberry32((id ^ Math.imul(seed + 1, 0x9e3779b1)) | 0);
  const mask = new Uint8Array(blocks);
  let any = false;
  for (let i = 0; i < blocks; i++) {
    mask[i] = random() < 0.5 ? 1 : 0;
    any ||= mask[i] === 1;
  }
  if (!any) mask[seed % blocks] = 1;
  return mask;
}

const xor = (into: Uint8Array, from: Uint8Array) => {
  for (let i = 0; i < into.length; i++) into[i] ^= from[i];
};

/** The stored bytes of every code of one round: a part header and a block each. */
export function makeSeries({ flags, stored }: Packed, id = crypto.getRandomValues(new Uint32Array(1))[0]): Uint8Array[] {
  if (stored.length === 0) throw new ColorQRError("EMPTY", "There is no data to encode.");
  const blocks = Math.ceil(stored.length / BLOCK_SIZE);
  if (blocks > MOST_BLOCKS) throw new ColorQRError("TOO_LARGE", "The content is too large for an animation.");
  const padded = new Uint8Array(blocks * BLOCK_SIZE);
  padded.set(stored);
  const crc = crc32(stored);
  return Array.from({ length: framesFor(blocks) }, (_, seed) => {
    const part = new Uint8Array(PART_HEADER + BLOCK_SIZE);
    const view = new DataView(part.buffer);
    view.setUint32(0, id);
    view.setUint32(4, stored.length);
    view.setUint8(8, flags);
    view.setUint16(9, BLOCK_SIZE);
    view.setUint16(11, seed);
    view.setUint32(13, crc);
    const block = part.subarray(PART_HEADER);
    chosen(id, seed, blocks).forEach((on, i) => on && xor(block, padded.subarray(i * BLOCK_SIZE, (i + 1) * BLOCK_SIZE)));
    return part;
  });
}

export interface Progress {
  /** Independent codes held, and how many are needed. */
  have: number;
  need: number;
  /** Set when the whole is rebuilt and its check passes. */
  done?: { flags: number; stored: Uint8Array };
}

interface Row {
  mask: Uint8Array;
  data: Uint8Array;
}

/** Puts the codes of one series together. A code of another series starts it again. */
export class Collector {
  private head?: { id: number; length: number; flags: number; crc: number };
  private blocks = 0;
  /** The rows kept, by the first block each one still depends on. */
  private rows: (Row | undefined)[] = [];
  private seen = new Set<number>();
  private have = 0;

  /** Forgets everything. */
  reset() {
    this.head = undefined;
    this.blocks = 0;
    this.rows = [];
    this.seen.clear();
    this.have = 0;
  }

  /** The series being collected, if any, as `{ have, need }`. */
  get progress(): Progress | undefined {
    return this.head ? { have: this.have, need: this.blocks } : undefined;
  }

  /** Adds the stored bytes of one code. A code that does not fit a series is left out. */
  add(part: Uint8Array): Progress | undefined {
    if (part.length !== PART_HEADER + BLOCK_SIZE) return this.progress;
    const view = new DataView(part.buffer, part.byteOffset, part.length);
    const head = { id: view.getUint32(0), length: view.getUint32(4), flags: view.getUint8(8), crc: view.getUint32(13) };
    const seed = view.getUint16(11);
    const blocks = Math.ceil(head.length / BLOCK_SIZE);
    if (view.getUint16(9) !== BLOCK_SIZE || head.length === 0 || blocks > MOST_BLOCKS) return this.progress;

    const same =
      this.head && this.head.id === head.id && this.head.length === head.length && this.head.flags === head.flags && this.head.crc === head.crc;
    if (!same) {
      this.reset();
      this.head = head;
      this.blocks = blocks;
      this.rows = new Array(blocks).fill(undefined);
    }
    if (this.seen.has(seed)) return this.progress;
    this.seen.add(seed);

    const row: Row = { mask: chosen(head.id, seed, blocks), data: part.slice(PART_HEADER) };
    for (let i = 0; i < blocks; i++) {
      if (!row.mask[i]) continue;
      const held = this.rows[i];
      if (!held) {
        this.rows[i] = row;
        this.have++;
        break;
      }
      xor(row.mask, held.mask);
      xor(row.data, held.data);
    }
    return this.have === blocks ? this.finish() : this.progress;
  }

  private finish(): Progress {
    const { blocks } = this;
    // Every row has its first block as its own; clear the later ones from the last up.
    for (let i = blocks - 1; i >= 0; i--) {
      const row = this.rows[i]!;
      for (let j = i + 1; j < blocks; j++) {
        if (!row.mask[j]) continue;
        xor(row.mask, this.rows[j]!.mask);
        xor(row.data, this.rows[j]!.data);
      }
    }
    const whole = new Uint8Array(blocks * BLOCK_SIZE);
    this.rows.forEach((row, i) => whole.set(row!.data, i * BLOCK_SIZE));
    const { length, flags, crc } = this.head!;
    const stored = whole.slice(0, length);
    if (crc32(stored) !== crc) {
      // Not the content that the header names: a code was wrong in a way the checks missed.
      this.reset();
      return { have: 0, need: blocks };
    }
    return { have: blocks, need: blocks, done: { flags, stored } };
  }
}
