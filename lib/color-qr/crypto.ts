// Password encryption of a code's content, with the browser's own cryptography.
// Stored bytes: salt (16), IV (12), then AES-256-GCM ciphertext and tag (16).

import { ColorQRError } from "./format";

const SALT_SIZE = 16;
const IV_SIZE = 12;
const TAG_SIZE = 16;
export const ENCRYPTION_OVERHEAD = SALT_SIZE + IV_SIZE + TAG_SIZE;
/** PBKDF2-SHA-256 rounds, to slow down guessing. Fixed for the format: changing it takes a new flag. */
const ITERATIONS = 600_000;

type Bytes = Uint8Array<ArrayBuffer>;

/** Keys already derived, so that reading a code again costs nothing. */
export type KeyCache = Map<string, Promise<CryptoKey>>;

function subtle(): SubtleCrypto {
  // Absent on plain HTTP from another device.
  if (!globalThis.crypto?.subtle) {
    throw new ColorQRError("INSECURE", "Passwords need a secure address: open this page over HTTPS.");
  }
  return globalThis.crypto.subtle;
}

async function derive(password: string, salt: Bytes): Promise<CryptoKey> {
  // The same characters can be composed differently from one device to another.
  const typed = new TextEncoder().encode(password.normalize("NFC"));
  const material = await subtle().importKey("raw", typed, "PBKDF2", false, ["deriveKey"]);
  return subtle().deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** The flags are authenticated with the content, so they cannot be altered unnoticed. */
const gcm = (iv: Bytes, flags: number) => ({ name: "AES-GCM", iv, additionalData: Uint8Array.of(flags) });

export async function encrypt(plain: Uint8Array, flags: number, password: string): Promise<Uint8Array> {
  subtle();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  const iv = crypto.getRandomValues(new Uint8Array(IV_SIZE));
  const key = await derive(password, salt);
  const sealed = await subtle().encrypt(gcm(iv, flags), key, plain as Bytes);
  const stored = new Uint8Array(SALT_SIZE + IV_SIZE + sealed.byteLength);
  stored.set(salt, 0);
  stored.set(iv, SALT_SIZE);
  stored.set(new Uint8Array(sealed), SALT_SIZE + IV_SIZE);
  return stored;
}

export async function decrypt(stored: Uint8Array, flags: number, password: string, keys?: KeyCache): Promise<Uint8Array> {
  if (stored.length <= ENCRYPTION_OVERHEAD) {
    throw new ColorQRError("CORRUPTED", "The content is damaged and cannot be unpacked.");
  }
  const salt = stored.slice(0, SALT_SIZE);
  const name = `${salt.join(",")}:${password}`;
  const key = keys?.get(name) ?? derive(password, salt);
  keys?.set(name, key);
  const ready = await key;
  try {
    const iv = stored.slice(SALT_SIZE, SALT_SIZE + IV_SIZE);
    return new Uint8Array(await subtle().decrypt(gcm(iv, flags), ready, stored.slice(SALT_SIZE + IV_SIZE)));
  } catch {
    // A damaged code fails its checksum before this, so it is the password.
    throw new ColorQRError("WRONG_PASSWORD", "Wrong password.");
  }
}
