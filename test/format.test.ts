import { describe, expect, test } from "vitest";
import { crc32, frame, LEVELS, maxDataSize, split, unframe } from "../lib/color-qr/format";
import { randomBytes } from "./helpers";

describe("framing", () => {
  test("CRC-32 matches the standard check value", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  test.each([1, 2, 3, 4, 5, 1000])("pads %i bytes into four equal parts and restores them", (n) => {
    const data = randomBytes(n);
    const parts = split(frame(data, "M"));
    expect(parts).toHaveLength(4);
    expect(new Set(parts.map((p) => p.length)).size).toBe(1);
    expect(parts[0].length).toBe(Math.ceil((9 + n) / 4));
    expect(unframe(parts)).toEqual(data);
  });

  test("capacity limits per level", () => {
    expect(LEVELS.map(maxDataSize)).toEqual([11803, 9315, 6643, 5083]);
  });

  test.each(LEVELS)("level %s rejects one byte over the maximum and states it", (level) => {
    const max = maxDataSize(level);
    expect(() => frame(new Uint8Array(max), level)).not.toThrow();
    expect(() => frame(new Uint8Array(max + 1), level)).toThrow(`${max} bytes`);
  });

  test("rejects empty input", () => {
    expect(() => frame(new Uint8Array(), "M")).toThrow(expect.objectContaining({ code: "EMPTY" }));
  });
});
