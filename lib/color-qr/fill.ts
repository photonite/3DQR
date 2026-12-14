// Making a code with a filled tail: how large the tail is for a QR version, and the code itself.

import QRCode from "qrcode";
import { decrypt } from "./crypto";
import { renderFrame, type Code } from "./encode";
import { ColorQRError, frame, HEADER_SIZE, LAYERS, type Level } from "./format";
import { decoyTail, hiddenTail, HIDDEN_OVERHEAD, roomOf } from "./hidden";
import { FLAG_ENCRYPTED, pack, type Content, type Packed } from "./payload";

/** The most a layer can hold beyond what it needs, when looking for the room of a QR version. */
const SEARCH_SPAN = 700;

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
  { hidden, password, room, grow = true }: { hidden?: Content; password?: string; room: number; grow?: boolean },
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
    // The code grows to hold the message, unless the room is fixed: then a larger message is refused.
    size = tailSize(packed.stored.length, grow ? Math.max(room, used) : room, level);
    tail = await hiddenTail(hidden, password, packed.flags, size);
  } else {
    size = tailSize(packed.stored.length, room, level);
    tail = decoyTail(size);
  }
  return { code: renderFrame(frame({ ...packed, tail }, level), level), tail, room: roomOf(size), used };
}
