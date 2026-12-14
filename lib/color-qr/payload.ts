// What a code carries: bytes, or a file with its name, compressed when that helps
// and encrypted when a password is given.

import { decrypt, encrypt, type KeyCache } from "./crypto";
import { ColorQRError } from "./format";

/** Content before compression, in a code to be made or just read. */
export const MAX_CONTENT_SIZE = 10_000;
/** What an animation of codes may carry, before compression. */
export const MAX_SERIES_SIZE = 100_000;
export const MAX_NAME_SIZE = 255;

export const FLAG_COMPRESSED = 1;
export const FLAG_FILE = 2;
export const FLAG_ENCRYPTED = 4;
/** The stored bytes are a part of a series of codes, not content. */
export const FLAG_PART = 8;

export interface Content {
  data: Uint8Array;
  /** Present when the content is a file. */
  name?: string;
}

/** The content of an encrypted code, as it is stored. */
export interface Locked {
  flags: number;
  stored: Uint8Array;
  /** The most the content may come to once unpacked. A single code's limit if absent. */
  limit?: number;
}

/** What reading a code gives: its content, or what a password is needed for. */
export type Outcome = Content | { locked: Locked };

/** One code of a series: the bytes of its part, to be put together with the others. */
export interface Part {
  part: Uint8Array;
}

/** What one code can be: a whole, or a part of an animation. */
export type Read = Outcome | Part;

/** Content as it is stored in a code. */
export interface Packed {
  flags: number;
  stored: Uint8Array;
  /** Bytes of the content itself, without name or compression. */
  size: number;
}

const encoder = new TextEncoder();
const byteLength = (text: string) => encoder.encode(text).length;

/**
 * A name that is safe to save under: no folders or control characters, and short
 * enough, keeping its extension.
 */
export function cleanName(name: string): string {
  // Also the characters that reorder text, which can disguise an extension.
  let clean = name.replace(
    /[/\\\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,
    "",
  );
  // Neither "." and "..", nor hidden files.
  clean = clean.replace(/^[.\s]+/, "").trim();
  if (!clean) return "file";
  if (byteLength(clean) <= MAX_NAME_SIZE) return clean;
  const dot = clean.lastIndexOf(".");
  const extension =
    dot > 0 && byteLength(clean.slice(dot)) <= 20 ? clean.slice(dot) : "";
  const stem = [...clean.slice(0, clean.length - extension.length)];
  while (byteLength(stem.join("") + extension) > MAX_NAME_SIZE) stem.pop();
  return stem.join("") + extension;
}

/** Runs bytes through a compression stream, giving up if the output passes `limit`. */
async function through(
  data: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  limit = Infinity,
): Promise<Uint8Array> {
  const reader = new Blob([data as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(stream)
    .getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new ColorQRError(
        "CORRUPTED",
        "The content is damaged: it expands too far.",
      );
    }
    chunks.push(value);
  }
  const out = new Uint8Array(length);
  chunks.reduce(
    (offset, chunk) => (out.set(chunk, offset), offset + chunk.length),
    0,
  );
  return out;
}

export async function pack(
  { data, name }: Content,
  password?: string,
  limit = MAX_CONTENT_SIZE,
): Promise<Packed> {
  if (data.length === 0)
    throw new ColorQRError("EMPTY", "There is no data to encode.");
  if (data.length > limit) {
    throw new ColorQRError(
      "TOO_LARGE",
      `The content is ${data.length} bytes; the most that can be packed is ${limit} bytes.`,
    );
  }
  let flags = 0;
  let body = data;
  if (name !== undefined) {
    const bytes = encoder.encode(cleanName(name));
    body = new Uint8Array(1 + bytes.length + data.length);
    body[0] = bytes.length;
    body.set(bytes, 1);
    body.set(data, 1 + bytes.length);
    flags |= FLAG_FILE;
  }
  const compressed = await through(body, new CompressionStream("deflate-raw"));
  if (compressed.length < body.length) {
    flags |= FLAG_COMPRESSED;
    body = compressed;
  }
  if (password) {
    flags |= FLAG_ENCRYPTED;
    body = await encrypt(body, flags, password);
  }
  return { flags, stored: body, size: data.length };
}

export async function unpack(locked: Locked): Promise<Outcome> {
  return whole(await unpackRead(locked));
}

/** What a code is when a whole is needed: a part of a series is not. */
export function whole(read: Read): Outcome {
  if ("part" in read) {
    throw new ColorQRError("UNSUPPORTED_VERSION", "This is one frame of an animation. Scan the animation with the camera.");
  }
  return read;
}

/** As `unpack`, but a part of a series is returned as it is. */
export async function unpackRead(locked: Locked): Promise<Read> {
  const { flags, stored } = locked;
  if (flags & FLAG_PART) return flags === FLAG_PART ? { part: stored } : unsupported();
  if (flags & ~(FLAG_COMPRESSED | FLAG_FILE | FLAG_ENCRYPTED)) return unsupported();
  return flags & FLAG_ENCRYPTED ? { locked } : open(locked);
}

function unsupported(): never {
  throw new ColorQRError("UNSUPPORTED_VERSION", "This code uses an option that this app does not know.");
}

/** The content of an encrypted code. */
export async function unlock(
  { flags, stored, limit }: Locked,
  password: string,
  keys?: KeyCache,
): Promise<Content> {
  const plain = await decrypt(stored, flags, password, keys);
  return open({ flags: flags & ~FLAG_ENCRYPTED, stored: plain, limit });
}

/** A read code as far as it could be opened, and why no further. */
export type Opened = { content: Content } | { locked: Locked; error?: string };

/** What was read, unlocked if there is a password that does it; otherwise why not. */
export async function attempt(
  read: Outcome,
  password: string,
  keys?: KeyCache,
): Promise<Opened> {
  if (!("locked" in read)) return { content: read };
  if (!password) return read;
  try {
    return { content: await unlock(read.locked, password, keys) };
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
    return { locked: read.locked, error: e.message };
  }
}

async function open({ flags, stored, limit: most = MAX_CONTENT_SIZE }: Locked): Promise<Content> {
  const damaged = () =>
    new ColorQRError(
      "CORRUPTED",
      "The content is damaged and cannot be unpacked.",
    );
  let body = stored;
  if (flags & FLAG_COMPRESSED) {
    // A file's name comes on top of its content.
    const limit =
      most + (flags & FLAG_FILE ? 1 + MAX_NAME_SIZE : 0);
    body = await through(
      stored,
      new DecompressionStream("deflate-raw"),
      limit,
    ).catch((e) => {
      throw e instanceof ColorQRError ? e : damaged();
    });
  }
  if (!(flags & FLAG_FILE)) {
    if (body.length > most) throw damaged();
    return { data: body };
  }
  const start = 1 + body[0];
  if (!(body.length > start) || body.length - start > most)
    throw damaged();
  // The code may come from anywhere: the name is cleaned again.
  return {
    data: body.slice(start),
    name: cleanName(new TextDecoder().decode(body.subarray(1, start))),
  };
}
