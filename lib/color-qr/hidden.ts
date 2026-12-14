// A second message in the free space of a locked code. The frame of a code may be longer than the
// stored bytes; readers stop at the length in the header. That tail is filled with a block locked
// by a second password, and a code with no hidden message gets random bytes of the same size, so
// that the two look alike. This file seals and opens the tail, which reading needs; `fill.ts`
// sizes it and makes the code, which needs the QR encoder.

import { decrypt, encrypt, ENCRYPTION_OVERHEAD, type KeyCache } from "./crypto";
import { ColorQRError } from "./format";
import {
  FLAG_ENCRYPTED,
  MAX_CONTENT_SIZE,
  open,
  pack,
  unlock,
  type Content,
  type Locked,
  type Opened,
  type Outcome,
} from "./payload";

/** Inside the lock: the flags of the hidden content and the length of its stored bytes. */
const INNER_HEADER = 3;
/** What a hidden block takes beside the message. */
export const HIDDEN_OVERHEAD = ENCRYPTION_OVERHEAD + INNER_HEADER;

type Bytes = Uint8Array<ArrayBuffer>;

/** How many bytes of a hidden message a tail of this size takes. */
export const roomOf = (tail: number) => Math.max(0, tail - HIDDEN_OVERHEAD);

function random(length: number): Bytes {
  const out = new Uint8Array(length);
  // One call gives 65536 bytes at most.
  for (let i = 0; i < length; i += 65536) crypto.getRandomValues(out.subarray(i, i + 65536));
  return out;
}

/** The tail of a locked code with no hidden message. */
export const decoyTail = random;

/** The tail of a locked code with a hidden message: the whole tail is the one locked block. */
export async function hiddenTail(
  content: Content,
  password: string,
  flags: number,
  tail: number,
): Promise<Uint8Array> {
  const { flags: inner, stored } = await pack(content);
  if (stored.length > roomOf(tail)) {
    throw new ColorQRError("TOO_LARGE", `The hidden message takes ${stored.length} bytes; the room is ${roomOf(tail)} bytes.`);
  }
  // The zeros after the message are locked with it, and look like the rest of the block.
  const plain = new Uint8Array(tail - ENCRYPTION_OVERHEAD);
  plain[0] = inner;
  new DataView(plain.buffer).setUint16(1, stored.length);
  plain.set(stored, INNER_HEADER);
  return encrypt(plain, flags, password);
}

/** What the password opened. */
export interface Either {
  content: Content;
  /** It was the hidden message, not the public content. */
  hidden: boolean;
}

const wrong = () => new ColorQRError("WRONG_PASSWORD", "Wrong password.");

/** The hidden message of a tail, or a wrong password: there may be none. */
async function openTail(locked: Locked, password: string, keys?: KeyCache): Promise<Content> {
  const { flags, tail = new Uint8Array(0) } = locked;
  // Without a block the time is still spent, so that it does not tell.
  const block = tail.length >= HIDDEN_OVERHEAD + 1 ? tail : random(HIDDEN_OVERHEAD + 1);
  const plain = await decrypt(block, flags, password, keys);
  const length = new DataView(plain.buffer, plain.byteOffset).getUint16(1);
  // Only a block that was locked with this password gets here, so this is damage.
  if (INNER_HEADER + length > plain.length) throw new ColorQRError("CORRUPTED", "The hidden message is damaged.");
  return open({ flags: plain[0], stored: plain.slice(INNER_HEADER, INNER_HEADER + length), limit: locked.limit ?? MAX_CONTENT_SIZE });
}

/**
 * Opens a locked code with one password: the public content if that is what it opens, and
 * otherwise the hidden message. Failing both is one wrong password, whether or not a message is there.
 */
export async function openEither(locked: Locked, password: string, keys?: KeyCache): Promise<Either> {
  if (!(locked.flags & FLAG_ENCRYPTED)) throw new ColorQRError("CORRUPTED", "The content is not locked.");
  try {
    return { content: await unlock(locked, password, keys), hidden: false };
  } catch (e) {
    if (!(e instanceof ColorQRError) || e.code !== "WRONG_PASSWORD") throw e;
  }
  try {
    return { content: await openTail(locked, password, keys), hidden: true };
  } catch (e) {
    if (!(e instanceof ColorQRError) || e.code !== "WRONG_PASSWORD") throw e;
    throw wrong();
  }
}

/** What was read, opened if there is a password that does it, to either message; otherwise why not. */
export async function attempt(read: Outcome, password: string, keys?: KeyCache): Promise<Opened> {
  if (!("locked" in read)) return { content: read };
  if (!password) return read;
  try {
    return { content: (await openEither(read.locked, password, keys)).content };
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
    return { locked: read.locked, error: e.message };
  }
}

/** What a look at the bytes of a tail shows, to compare a secret with a decoy. */
export interface Spread {
  length: number;
  /** Mean of the byte values: 127.5 for random bytes. */
  mean: number;
  /** Chi-square of the 16 values of a half byte against an even spread, which is 15 on average. */
  chiSquare: number;
  /** The share of the bits that are set: 0.5 for random bytes. */
  ones: number;
  /** Within the limits that random bytes keep, which a chance of one in a million would pass. */
  random: boolean;
}

export function spread(bytes: Uint8Array): Spread {
  const counts = new Array(16).fill(0);
  let sum = 0;
  let ones = 0;
  for (const b of bytes) {
    counts[b >> 4]++;
    counts[b & 15]++;
    sum += b;
    for (let v = b; v; v &= v - 1) ones++;
  }
  const expected = (bytes.length * 2) / 16;
  const chiSquare = counts.reduce((total, n) => total + (n - expected) ** 2 / expected, 0);
  const bits = bytes.length * 8;
  const share = bits ? ones / bits : 0;
  return {
    length: bytes.length,
    mean: bytes.length ? sum / bytes.length : 0,
    chiSquare,
    ones: share,
    random: bits > 0 && chiSquare <= 50 && Math.abs(share - 0.5) <= 5 / Math.sqrt(bits),
  };
}
