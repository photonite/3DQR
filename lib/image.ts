// What kind of picture some bytes are, and how large, read from their headers alone.
// The browser is not asked to decode anything: a few kilobytes can state dimensions
// that would fill the memory.

export interface ImageInfo {
  type: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  width: number;
  height: number;
}

/** The largest width or height that is previewed. */
export const MAX_PREVIEW_SIDE = 4096;

const matches = (data: Uint8Array, at: number, bytes: string) =>
  data.length >= at + bytes.length && [...bytes].every((c, i) => data[at + i] === c.charCodeAt(0));

function jpegSize(data: Uint8Array, view: DataView) {
  // Segments follow each other; a "start of frame" one states the size.
  for (let at = 2; at + 9 <= data.length; ) {
    if (data[at] !== 0xff) return undefined;
    const marker = data[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: view.getUint16(at + 7), height: view.getUint16(at + 5) };
    }
    at += 2 + view.getUint16(at + 2);
  }
  return undefined;
}

function webpSize(data: Uint8Array, view: DataView) {
  if (data.length < 30) return undefined;
  const uint24 = (at: number) => data[at] | (data[at + 1] << 8) | (data[at + 2] << 16);
  if (matches(data, 12, "VP8 ")) {
    return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
  }
  if (matches(data, 12, "VP8L") && data[20] === 0x2f) {
    const bits = view.getUint32(21, true);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }
  if (matches(data, 12, "VP8X")) return { width: 1 + uint24(24), height: 1 + uint24(27) };
  return undefined;
}

export function imageInfo(data: Uint8Array): ImageInfo | undefined {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (matches(data, 0, "\x89PNG\r\n\x1a\n") && matches(data, 12, "IHDR") && data.length >= 24) {
    return { type: "image/png", width: view.getUint32(16), height: view.getUint32(20) };
  }
  if ((matches(data, 0, "GIF87a") || matches(data, 0, "GIF89a")) && data.length >= 10) {
    return { type: "image/gif", width: view.getUint16(6, true), height: view.getUint16(8, true) };
  }
  if (matches(data, 0, "\xff\xd8\xff")) {
    const size = jpegSize(data, view);
    return size && { type: "image/jpeg", ...size };
  }
  if (matches(data, 0, "RIFF") && matches(data, 8, "WEBP")) {
    const size = webpSize(data, view);
    return size && { type: "image/webp", ...size };
  }
  return undefined;
}

/** The picture to preview, if the bytes are one of a reasonable size. */
export function previewable(data: Uint8Array): ImageInfo | undefined {
  const info = imageInfo(data);
  const fits = (side: number) => side >= 1 && side <= MAX_PREVIEW_SIDE;
  return info && fits(info.width) && fits(info.height) ? info : undefined;
}
