// A second message in the free space of a locked code. The frame of a code may be longer than the
// stored bytes; readers stop at the length in the header. Here that tail is filled, to the last
// byte the QR codes can hold, with a block locked by a second password, and a code with no hidden
// message gets random bytes of the same size, so that the two look alike.

import QRCode from "qrcode";
import { decrypt, encrypt, ENCRYPTION_OVERHEAD, type KeyCache } from "./crypto";
import { renderFrame, type Code } from "./encode";
import { ColorQRError, frame, HEADER_SIZE, LAYERS, type Level } from "./format";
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
  type Packed,
} from "./payload";

/** Inside the lock: the flags of the hidden content and the length of its stored bytes. */
const INNER_HEADER = 3;
/** What a hidden block takes beside the message. */
export const HIDDEN_OVERHEAD = ENCRYPTION_OVERHEAD + INNER_HEADER;
/** The most a layer can hold beyond what it needs, when looking for the room of a QR version. */
const SEARCH_SPAN = 700;

type Bytes = Uint8Array<ArrayBuffer>;

/** The version of QR code that holds this many bytes in byte mode. */
function versionFor(bytes: number, level: Level): number {
  return QRCode.create([{ data: new Uint8Array(bytes), mode: "byte" }], { errorCorrectionLevel: level }).version;
}

/** The most bytes a QR code of this version holds in byte mode, from `least` that it does. */
function capacity(version: number, level: Level, least: number): number {
  const fits = (bytes: number) => {
    try {
      QRCode.create([{ data: new Uint8Array(bytes), mode: "byte" }], { errorCorrectionLevel: level, version });
      return true;
    } catch {
      return false;
    }
  };
  let low = least;
  let high = least + SEARCH_SPAN;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}

/**
 * The size of the tail that fills the code: at least `room` bytes for a hidden message, and so
 * much more as the QR version that results has left over.
 */
export function tailSize(storedLength: number, room: number, level: Level): number {
  const wanted = HIDDEN_OVERHEAD + Math.max(0, room);
  const layer = Math.ceil((HEADER_SIZE + storedLength + wanted) / LAYERS);
  let full;
  try {
    full = capacity(versionFor(layer, level), level, layer);
  } catch {
    throw new ColorQRError("TOO_LARGE", `A code at level ${level} cannot hold that much: ${room} bytes of room.`);
  }
  return full * LAYERS - HEADER_SIZE - storedLength;
}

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
  if (INNER_HEADER + length > plain.length || tail.length < HIDDEN_OVERHEAD + 1) throw wrong();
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

/** A code made to hide in, with how it was filled. */
export interface HiddenCode {
  code: Code;
  /** Bytes of the tail, which fills the code. */
  tail: Uint8Array;
  /** Bytes a hidden message may take, and how many it does. */
  room: number;
  used: number;
}

/**
 * The code of locked content, its free space filled to the end: with `hidden` locked by
 * `password` if given, and otherwise with random bytes. At least `room` bytes are kept for a message.
 */
export async function encodeHidden(
  packed: Packed,
  level: Level,
  { hidden, password, room }: { hidden?: Content; password?: string; room: number },
): Promise<HiddenCode> {
  if (!(packed.flags & FLAG_ENCRYPTED)) {
    throw new ColorQRError("CORRUPTED", "Only a locked code can hide a message.");
  }
  let tail: Uint8Array;
  let used = 0;
  let size: number;
  if (hidden) {
    if (!password) throw new ColorQRError("EMPTY", "Enter a password for the hidden message.");
    // The first password would answer for it.
    const same = await decrypt(packed.stored, packed.flags, password).then(
      () => true,
      () => false,
    );
    if (same) throw new ColorQRError("CORRUPTED", "The two passwords must differ.");
    used = (await pack(hidden)).stored.length;
    // At least what the message takes.
    size = tailSize(packed.stored.length, Math.max(room, used), level);
    tail = await hiddenTail(hidden, password, packed.flags, size);
  } else {
    size = tailSize(packed.stored.length, room, level);
    tail = decoyTail(size);
  }
  return { code: renderFrame(frame({ ...packed, tail }, level), level), tail, room: roomOf(size), used };
}
