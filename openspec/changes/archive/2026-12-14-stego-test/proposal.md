# Proposal

## Why

A code locked with a password shows that it holds a secret, but not whether it holds a second one. Content that has to be denied, not only protected, needs a place that looks like nothing: the free space of a locked code can hold a second, separately locked message, if every locked code fills that space with random bytes, so that a code with a secret and a code without one look alike.

## What Changes

- A locked code can be made with a hidden message after its public content, in the space the code has left, and the space is always filled to the end with the hidden message and random bytes, so that every locked code looks full. A locked code with no hidden message is a decoy.
- The hidden message has its own password, which must differ from the first, and nothing in the code says whether a hidden message is there.
- Reading takes one password: the scan tries it on the public content and, when that fails, on the hidden message, and says only "Wrong password" when neither opens.
- A new test page, `/stego-test`, makes such codes and reads them back from the camera or a photo, and shows that a code with a secret and a decoy do not differ. Create and Read pages stay as they are.
- Codes without a password, and codes made by the Create page, are unchanged; the fill belongs to the test page until it is carried over.

## Capabilities

### New Capabilities
- `color-qr-hidden`: a hidden message in the free space of a locked code, its own password, a space that is always filled, and reading with one password.
- `stego-test`: a test page that makes and reads such codes, and compares a secret with a decoy.

### Modified Capabilities

## Impact

- `lib/color-qr`: `format.ts` (a frame may carry a tail; reading returns it), `payload.ts` (a locked code carries its tail), a new `hidden.ts`, tests.
- `app/stego-test/` (new page); the camera reader and the photo reader are reused. No new dependency.
- No change to the code format version: older readers ignore the tail.
