# Tasks

## 1. The tail of a frame

- [x] 1.1 Let `frame` take a tail after the stored bytes, and `unframe` return it, with `Locked` carrying it through `unpackRead` and `readChannels`. Verify with unit tests: a code with a tail reads the same stored bytes as without, through `renderFrame` and `readChannels`, and the old test suite still passes (`npm test`, `npx tsc --noEmit`).
- [x] 1.2 Find the room a QR version leaves, and the size of tail that fills each layer exactly. Verify with a test that, for several sizes and levels, the rendered layers are the version predicted, and that one byte more takes a bigger version.

## 2. The hidden message

- [x] 2.1 Make `lib/color-qr/hidden.ts`: seal a hidden content into a full tail (with its own password, flags and length inside), make a decoy tail of random bytes, and open a tail with a password. Verify with unit tests: round trip of text and of a file, wrong password, a message too large for the room, and equal passwords refused.
- [x] 2.2 Open either: try the password on the public content, then always on the tail, with one "Wrong password" for a failure of both, and "unreadable" kept apart. Verify with unit tests of the four outcomes, and that both attempts run when the code holds no hidden message.
- [x] 2.3 Verify that a secret and a decoy tail cannot be told apart: a test over many codes that compares their byte spread and runs a chi-square and a runs count at a set limit, and that the public content and the flags are the same in both.

## 3. The test page

- [x] 3.1 Add `app/stego-test`: the form (public text and password, hidden text and password, room), the code made, the room and use shown, the decoy when the hidden text is empty. Verify with `npx tsc --noEmit` and a browser check that a code appears, a too-large message is refused and equal passwords are refused.
- [x] 3.2 Read a code from the camera or from a photo with one password, and say which it was. Verify with a browser check with a fake camera and a PNG of a code: the first password gives the public text, the second the hidden text, a third "Wrong password", and nothing is sent anywhere.
- [x] 3.3 Add the comparison of a secret and a decoy to the page. Verify with a browser check that it reports equal length and figures.

## 4. Documentation and phone check

- [x] 4.1 Describe the hidden message in the README: what it is, the two passwords, what is and is not hidden, and that it is a test page for now. Verify by reading it.
- [x] 4.2 On the phone, make a code with a hidden message at a small, a middle and a large room, scan each with both passwords, and note the time and the failures.
