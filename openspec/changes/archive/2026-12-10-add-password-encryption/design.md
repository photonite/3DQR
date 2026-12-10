# Design

## Context

`pack` compresses content and its file name into `stored` bytes and a flags byte; `unpack` reverses it and already rejects flags it does not know. Readers run in a worker and return unpacked content. During a preview the scanner re-reads the code about every two seconds and compares the content with what it shows. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Content that cannot be read without the password, even by someone who has the image.
- A preview that keeps following and noticing new codes at the same cost as now.

**Non-Goals:**
- Hiding that a code is encrypted, how large its content is, or whether it is a file.
- Recovering a lost password.

## Decisions

### Cipher and key
AES-256-GCM with a key from PBKDF2-SHA-256, 600,000 iterations, both from Web Crypto. Argon2 resists guessing better but needs another WebAssembly library. The password is normalized to NFC before use.

### Stored layout
A new flag marks encryption. The stored bytes are salt (16), IV (12) and ciphertext with its tag (16 more than the plain bytes), so 44 bytes are added. Salt and IV are new for every code. Compression comes first, then encryption. The flags byte is authenticated with the ciphertext. The format version stays 3, and the checksum covers the stored bytes, so it says nothing about the plain content. The iteration count is fixed by the flag; changing it takes a new flag.

### Locked results
Readers do not take a password. For an encrypted code they return the flags and stored bytes, and the page decrypts. The password then never reaches the worker, a result can be unlocked without reading the code again, and Web Crypto is asynchronous, so the page stays responsive.

### Keeping the preview in sync
Following the code uses only the markers. A re-read compares the encrypted bytes with the last ones and does nothing if they are the same. For new bytes the key is derived once and cached by salt while the scanner is open.

### One password for the Read page
The checkbox and field sit above the scanning and upload panels, since the full-screen scanner has no room for typing and the password must be there before a scan. A result's unlock field submits on Enter or its button, not on each keystroke.

### Strength
`@zxcvbn-ts` with its common and English lists, loaded when the Create checkbox is ticked. Counting character classes would rate "Password1!" well. A score under 3 of 4 gets a warning. A show/hide toggle replaces a second confirmation field.

## Risks / Trade-offs

- [A photo of a code allows unlimited offline guessing] → slow key derivation and a strength rating; the content is only as safe as the password.
- [A mistyped password loses the content] → show/hide toggle and a plain statement that there is no recovery.
- [Key derivation is slow on a phone] → once per code. The user tried it on their phone and reported that it works; no timing was measured.
- [The strength lists are large] → loaded only when asked for.
