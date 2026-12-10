// What a code carries: bytes, or a file with its name, compressed when that helps.

import { ColorQRError } from "./format";

/** Content before compression, in a code to be made or just read. */
export const MAX_CONTENT_SIZE = 10_000_000;
export const MAX_NAME_SIZE = 255;

export const FLAG_COMPRESSED = 1;
export const FLAG_FILE = 2;

export interface Content {
  data: Uint8Array;
  /** Present when the content is a file. */
  name?: string;
}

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
  let clean = name.replace(/[/\\\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
  // Neither "." and "..", nor hidden files.
  clean = clean.replace(/^[.\s]+/, "").trim();
  if (!clean) return "file";
  if (byteLength(clean) <= MAX_NAME_SIZE) return clean;
  const dot = clean.lastIndexOf(".");
  const extension = dot > 0 && byteLength(clean.slice(dot)) <= 20 ? clean.slice(dot) : "";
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
  const reader = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new ColorQRError("CORRUPTED", "The content is damaged: it expands too far.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(length);
  chunks.reduce((offset, chunk) => (out.set(chunk, offset), offset + chunk.length), 0);
  return out;
}

export async function pack({ data, name }: Content): Promise<Packed> {
  if (data.length === 0) throw new ColorQRError("EMPTY", "There is no data to encode.");
  if (data.length > MAX_CONTENT_SIZE) {
    throw new ColorQRError(
      "TOO_LARGE",
      `The content is ${data.length} bytes; the most that can be packed is ${MAX_CONTENT_SIZE} bytes.`,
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
  if (compressed.length < body.length) return { flags: flags | FLAG_COMPRESSED, stored: compressed, size: data.length };
  return { flags, stored: body, size: data.length };
}

export async function unpack({ flags, stored }: Pick<Packed, "flags" | "stored">): Promise<Content> {
  if (flags & ~(FLAG_COMPRESSED | FLAG_FILE)) {
    throw new ColorQRError("UNSUPPORTED_VERSION", "This code uses an option that this app does not know.");
  }
  const damaged = () => new ColorQRError("CORRUPTED", "The content is damaged and cannot be unpacked.");
  let body = stored;
  if (flags & FLAG_COMPRESSED) {
    // A file's name comes on top of its content.
    const limit = MAX_CONTENT_SIZE + (flags & FLAG_FILE ? 1 + MAX_NAME_SIZE : 0);
    body = await through(stored, new DecompressionStream("deflate-raw"), limit).catch((e) => {
      throw e instanceof ColorQRError ? e : damaged();
    });
  }
  if (!(flags & FLAG_FILE)) {
    if (body.length > MAX_CONTENT_SIZE) throw damaged();
    return { data: body };
  }
  const start = 1 + body[0];
  if (!(body.length > start) || body.length - start > MAX_CONTENT_SIZE) throw damaged();
  // The code may come from anywhere: the name is cleaned again.
  return { data: body.slice(start), name: cleanName(new TextDecoder().decode(body.subarray(1, start))) };
}
