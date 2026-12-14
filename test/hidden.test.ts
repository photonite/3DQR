import QRCode from "qrcode";
import { describe, expect, test } from "vitest";
import {
  attempt,
  decode,
  encodeHidden,
  FLAG_ENCRYPTED,
  HEADER_SIZE,
  maxDataSize,
  openEither,
  pack,
  roomOf,
  spread,
  tailSize,
  unlock,
  type Content,
  type KeyCache,
  type Level,
  type Locked,
} from "../lib/color-qr";
import { randomBytes, throughPNG } from "./helpers";

const text = (s: string): Content => ({ data: new TextEncoder().encode(s) });
const keys: KeyCache = new Map();
const read = async (image: Awaited<ReturnType<typeof encodeHidden>>["code"]): Promise<Locked> => {
  const outcome = await decode(throughPNG(image));
  if (!("locked" in outcome)) throw new Error("Not locked.");
  return outcome.locked;
};

describe("the room of a code", () => {
  test.each(["L", "M", "Q", "H"] as Level[])("at level %s the tail fills every layer to the last byte", (level) => {
    for (const [stored, room] of [[30, 0], [200, 40], [500, 300], [900, 700]]) {
      const tail = tailSize(stored, room, level);
      expect(roomOf(tail)).toBeGreaterThanOrEqual(room);
      const layer = (HEADER_SIZE + stored + tail) / 3;
      expect(Number.isInteger(layer)).toBe(true);
      const version = QRCode.create([{ data: new Uint8Array(layer), mode: "byte" }], { errorCorrectionLevel: level }).version;
      // The smallest version that holds a layer of this size, full to the end: one byte more needs another.
      const more = QRCode.create([{ data: new Uint8Array(layer + 1), mode: "byte" }], { errorCorrectionLevel: level }).version;
      expect(more).toBeGreaterThan(version);
    }
  });

  test("a room beyond the largest code is refused", () => {
    expect(() => tailSize(100, maxDataSize("H"), "H")).toThrow(/cannot hold/);
  });
});

describe("a hidden message", () => {
  test("the public content is read as in any locked code, with a tail that fills the code", async () => {
    const packed = await pack(text("public words"), "first");
    const made = await encodeHidden(packed, "M", { hidden: text("the secret"), password: "second", room: 100 });
    const locked = await read(made.code);
    expect(locked.stored).toEqual(packed.stored);
    expect(locked.tail!.length).toBeGreaterThanOrEqual(made.tail.length);
    expect(locked.tail!.slice(0, made.tail.length)).toEqual(made.tail);
    expect((await unlock(locked, "first", keys)).data).toEqual(text("public words").data);
    expect(made.room).toBeGreaterThanOrEqual(100);
    expect(made.used).toBeGreaterThan(0);
  });

  test("one password opens either", async () => {
    const packed = await pack(text("public words"), "first");
    const locked = await read((await encodeHidden(packed, "M", { hidden: text("the secret"), password: "second", room: 100 })).code);
    expect(await openEither(locked, "first", keys)).toEqual({ content: text("public words"), hidden: false });
    expect(await openEither(locked, "second", keys)).toEqual({ content: text("the secret"), hidden: true });
  });

  test("a file can be hidden", async () => {
    const packed = await pack(text("public"), "first");
    const file = { data: randomBytes(150), name: "note.bin" };
    const locked = await read((await encodeHidden(packed, "M", { hidden: file, password: "second", room: 200 })).code);
    expect((await openEither(locked, "second", keys)).content).toEqual(file);
  });

  test("another password opens neither, with or without a hidden message, the same way", async () => {
    const packed = await pack(text("public words"), "first");
    const secret = await read((await encodeHidden(packed, "M", { hidden: text("the secret"), password: "second", room: 100 })).code);
    const decoy = await read((await encodeHidden(packed, "M", { room: 100 })).code);
    const plainLocked = await read((await encodeHidden(packed, "M", { room: 0 })).code);
    for (const locked of [secret, decoy, plainLocked]) {
      const error = await openEither(locked, "third", keys).catch((e) => e);
      expect(error.code).toBe("WRONG_PASSWORD");
      expect(error.message).toBe("Wrong password.");
    }
    // A decoy does not answer to the second password either.
    expect((await openEither(decoy, "second", keys).catch((e) => e)).code).toBe("WRONG_PASSWORD");
  });

  test("a locked code that has no tail still tries the second lock", async () => {
    const packed = await pack(text("public words"), "first");
    const locked: Locked = { flags: packed.flags, stored: packed.stored };
    const fresh: KeyCache = new Map();
    await openEither(locked, "other", fresh).catch(() => undefined);
    // One key for the public content, and one for the made-up block.
    expect(fresh.size).toBe(2);
  });

  test("without a room asked, the code is as large as the message needs", async () => {
    const packed = await pack(text("public"), "first");
    const message = { data: randomBytes(500, 9) };
    const made = await encodeHidden(packed, "M", { hidden: message, password: "second", room: 0 });
    expect(made.room).toBeGreaterThanOrEqual(made.used);
    const locked = await read(made.code);
    expect((await openEither(locked, "second", keys)).content).toEqual(message);
    // A locked code with no message is filled all the same.
    const decoy = await encodeHidden(packed, "M", { room: 0 });
    expect(decoy.tail.length).toBeGreaterThanOrEqual(47);
  });

  test("with the room fixed, a message that does not fit it is refused", async () => {
    const packed = await pack(text("public"), "first");
    await expect(
      encodeHidden(packed, "M", { hidden: { data: randomBytes(3000) }, password: "second", room: 10, grow: false }),
    ).rejects.toThrow(/room is/);
  });

  test("a message beyond what a code holds is refused, and equal passwords too", async () => {
    const packed = await pack(text("public"), "first");
    await expect(encodeHidden(packed, "M", { hidden: { data: randomBytes(7000) }, password: "second", room: 10 })).rejects.toThrow(/cannot hold/);
    await expect(encodeHidden(packed, "M", { hidden: text("x"), password: "first", room: 10 })).rejects.toThrow(/must differ/);
    await expect(encodeHidden(await pack(text("public")), "M", { room: 10 })).rejects.toThrow(/locked/);
  });

  test("the flags of the code are part of the lock", async () => {
    const packed = await pack(text("public words"), "first");
    const locked = await read((await encodeHidden(packed, "M", { hidden: text("the secret"), password: "second", room: 100 })).code);
    const other = { ...locked, flags: locked.flags ^ 1 };
    expect((await openEither(other, "second", keys).catch((e) => e)).code).toBe("WRONG_PASSWORD");
    expect(locked.flags & FLAG_ENCRYPTED).toBeTruthy();
  });
});

describe("attempt", () => {
  test("opens the public content, the hidden message, or says wrong password", async () => {
    const packed = await pack(text("public words"), "first");
    const made = await encodeHidden(packed, "M", { hidden: text("the secret"), password: "second", room: 100 });
    const outcome = { locked: await read(made.code) };
    expect(await attempt(outcome, "first", keys)).toEqual({ content: text("public words") });
    expect(await attempt(outcome, "second", keys)).toEqual({ content: text("the secret") });
    expect(await attempt(outcome, "third", keys)).toEqual({ locked: outcome.locked, error: "Wrong password." });
    // Nothing to open with: the code is returned as it is.
    expect(await attempt(outcome, "")).toBe(outcome);
    expect(await attempt(text("open"), "x")).toEqual({ content: text("open") });
  });
});

describe("a secret and a decoy", () => {
  test("cannot be told apart by their bytes", async () => {
    const packed = await pack(text("public words"), "first");
    const tails = { secret: [] as Uint8Array[], decoy: [] as Uint8Array[] };
    for (let i = 0; i < 4; i++) {
      tails.secret.push((await encodeHidden(packed, "M", { hidden: text("the secret " + i), password: "second", room: 600 })).tail);
      tails.decoy.push((await encodeHidden(packed, "M", { room: 600 })).tail);
    }
    const join = (parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((p) => [...p]));
    const [secret, decoy] = [spread(join(tails.secret)), spread(join(tails.decoy))];
    expect(secret.length).toBe(decoy.length);
    expect(secret.random).toBe(true);
    expect(decoy.random).toBe(true);
    // Five standard deviations of the mean of random bytes (73.9 each).
    const limit = (5 * 73.9) / Math.sqrt(secret.length);
    expect(Math.abs(secret.mean - 127.5)).toBeLessThan(limit);
    expect(Math.abs(decoy.mean - 127.5)).toBeLessThan(limit);
  });

  test("the spread test does catch bytes that are not random", () => {
    expect(spread(new Uint8Array(500)).random).toBe(false);
    expect(spread(new TextEncoder().encode("the quick brown fox ".repeat(40))).random).toBe(false);
  });
});
