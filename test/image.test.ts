import { PNG } from "pngjs";
import { describe, expect, test } from "vitest";
import { imageInfo, previewable } from "../lib/image";

const bytes = (...parts: (string | number[])[]) =>
  Uint8Array.from(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));
const be16 = (n: number) => [n >> 8, n & 255];
const le16 = (n: number) => [n & 255, n >> 8];
const le24 = (n: number) => [n & 255, (n >> 8) & 255, n >> 16];

const png = (width: number, height: number) => new Uint8Array(PNG.sync.write(new PNG({ width, height })));
const gif = (width: number, height: number) => bytes("GIF89a", le16(width), le16(height), [0, 0, 0]);
// An application segment, a table, then the frame header.
const jpeg = (width: number, height: number) =>
  bytes([0xff, 0xd8, 0xff, 0xe0], be16(4), [1, 2], [0xff, 0xc4], be16(3), [9], [0xff, 0xc2], be16(11), [8], be16(height), be16(width), [1, 1, 17, 0]);
const riff = (chunk: string, body: number[]) => bytes("RIFF", [0, 0, 0, 0], "WEBP", chunk, [0, 0, 0, 0], body);
const webp = {
  lossy: (w: number, h: number) => riff("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, ...le16(w), ...le16(h)]),
  lossless: (w: number, h: number) => {
    const bits = (w - 1) | ((h - 1) << 14);
    return riff("VP8L", [0x2f, bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, bits >>> 24, 0, 0, 0, 0, 0]);
  },
  extended: (w: number, h: number) => riff("VP8X", [0, 0, 0, 0, ...le24(w - 1), ...le24(h - 1)]),
};

describe("image headers", () => {
  test.each([
    ["image/png", png],
    ["image/gif", gif],
    ["image/jpeg", jpeg],
    ["image/webp", webp.lossy],
    ["image/webp", webp.lossless],
    ["image/webp", webp.extended],
  ] as const)("%s with its size", (type, make) => {
    expect(imageInfo(make(300, 200))).toEqual({ type, width: 300, height: 200 });
    expect(previewable(make(300, 200))).toBeDefined();
  });

  test.each([
    ["text", bytes("just some text, long enough to look at")],
    ["SVG", bytes('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')],
    ["a cut-off PNG", png(10, 10).slice(0, 18)],
    ["a cut-off JPEG", jpeg(10, 10).slice(0, 12)],
    ["a JPEG without a frame", bytes([0xff, 0xd8, 0xff, 0xd9, 0, 0, 0, 0, 0, 0, 0])],
    ["nothing", bytes("")],
  ])("%s is not an image", (_, data) => {
    expect(imageInfo(data)).toBeUndefined();
  });

  test.each([
    [4096, 4096, true],
    [4097, 10, false],
    [10, 60000, false],
    [0, 10, false],
  ])("%i by %i is previewed: %s", (width, height, ok) => {
    expect(previewable(gif(width, height)) !== undefined).toBe(ok);
  });
});
