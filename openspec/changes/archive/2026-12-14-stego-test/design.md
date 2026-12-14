# Design

## Context

A color code is a framed payload (header, stored bytes, zero fill to a multiple of 3) cut into three equal parts, each a byte-mode QR code (`format.ts`, `encode.ts`). The reader gets each layer's bytes from zxing, joins them and `unframe` returns the stored bytes by the length in the header; bytes after them are ignored. Locked content is AES-256-GCM with a PBKDF2 key, the flags authenticated (`crypto.ts`). See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- A locked code whose free space is full of bytes that look random, with or without a hidden message.
- Reading with one password, and no way to tell a decoy from a secret except with the second password.
- Nothing new to decode: the same reader, so phone reading is as good as today's.

**Non-Goals:**
- Hiding that a code is locked, or that it was made by this app.
- Changing the Create and Read pages, codes without a password, or the format version.
- Hiding inside the error correction or the padding codewords of the QR itself.
- Animations: a series carries no hidden message.

## Decisions

**The free space is the tail of the frame, not the padding codewords of the QR.** The frame is made longer, after the stored bytes, so that each layer's QR code is full: zxing returns these bytes, `unframe` has always ignored them, and old readers still read the code. Nothing new has to be written or decoded, where the padding codewords would have needed a writer of our own for the codewords and a Reed-Solomon decoder to read them, since zxing does not return them. Alternative: padding codewords. Rejected for that cost, with the same hiding in the end.

**The whole tail is one encrypted block.** The tail is `salt, IV, AES-GCM(flags, hidden bytes, zeros to the end)`, with the key from the second password, using the existing `encrypt` and `decrypt`. The inside is: flags of the hidden content, its length (2 bytes), its stored bytes, zeros. The zeros are encrypted, so the tail is random as far as the end, and the length lives inside. A decoy is the same number of random bytes. Alternative: a random fill after a shorter block, which needs a length outside the encryption.

**Full means the whole capacity of the QR version.** The version of a layer is the smallest one that holds header, stored bytes and the room asked for, and the tail then grows to what that version holds, found by trying sizes against the QR encoder, so that no slack is left for the standard padding (`EC 11`). The room asked for is chosen in the test page.

**One password, two tries.** The reader opens the public content with the password. If that fails with a wrong password, it opens the tail with it. When the first fails the second is always run, on the real tail of a locked code, and the two failures give one message. A tail too short to be a block is also a "Wrong password". The passwords must differ, or the public content would always answer.

**Where the code lives.** `format.ts` `frame` takes a tail and `unframe` returns it, `Locked` carries it, `hidden.ts` seals, opens and sizes it, and a function opens either. The test page uses them and the camera reader and the photo reader as they are.

## Risks / Trade-offs

- [A full code reveals this app] → Accepted: the hidden message is hidden among this app's locked codes, not among all codes. Stated in the README.
- [The fill is in the test page only] → Decoys and normal Create codes would differ until Create fills too; left for a later change, and the page says so.
- [A bigger code reads worse] → The room is chosen by the user, and the page shows the size; larger rooms need the phone check.
- [Two key derivations cost time on every wrong password] → Keys are cached per salt and password as today; a wrong password costs two.
- [A random fill makes a bigger code than the content needs] → That is the point; the size is the user's choice.

## Open Questions

- How much room is useful before phone reading fails: measured with the test page, then decided for Create.
