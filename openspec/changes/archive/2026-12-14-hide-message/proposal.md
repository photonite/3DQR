# Proposal

## Why

The hidden message works on the test page: it reads from a phone with one password. It is only useful if people can make such codes where they make all others, and if the codes they make with a password are all alike, so that a hidden message is hidden among them.

## What Changes

- On the Create page, a code protected with a password is made full: its free space is filled to the end with random bytes, or with a hidden message when one is given. Codes without a password are made as before.
- With a password ticked, the Create page offers "Hide a message in the code": a message and its own password, which must differ from the first. The room for the message is what the message takes, and the code is as large as that needs.
- Reading a protected code anywhere (Read page, camera scan, the unlock form) takes one password and opens whichever it fits: the public content or the hidden message. A wrong password is the same answer in every case.
- The size shown on the Create page for a protected code counts what the fill takes.
- The test page stays as it is, as the place to compare a secret with a decoy.
- Animations are not filled and cannot hide a message.

## Capabilities

### New Capabilities

### Modified Capabilities
- `color-qr-hidden`: every protected code the Create page makes is filled; reading with one password works on the Read page, the scan and the unlock form.
- `color-qr-web-ui`: the Create page's option to hide a message, and the size shown for a protected code.

## Impact

- `lib/color-qr`: the opening of a locked code with a password (`attempt`) moves to `hidden.ts` and tries both; `encodeHidden` takes the size of the message as the room it needs.
- `app/Generate.tsx` (the option, the fill, the size shown), `app/Read.tsx`, `app/Scan.tsx`, `app/Unlock.tsx` (open with the new function).
- Codes made before this change read as before; locked codes made after it are larger by at least the fill. No dependency, no format change.
