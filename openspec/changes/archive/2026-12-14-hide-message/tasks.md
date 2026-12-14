# Tasks

## 1. Reading

- [x] 1.1 Move `attempt` to `lib/color-qr/hidden.ts` so that it opens the hidden message when the password does not open the public content, and import it from there in `Read.tsx`, `Scan.tsx` and `Unlock.tsx`. Verify with unit tests of `attempt` (public password, hidden password, wrong password, unlocked code) and `npx tsc --noEmit`, `npm test`.

## 2. Making

- [x] 2.1 Let `encodeHidden` take the size of the message as the room it needs when none is asked, and make the Create page's protected single code with it (a decoy when no message). Verify with a unit test that a protected code made this way reads with the first password, and that the animation path is unchanged.
- [x] 2.2 Count the fill in the size shown for a protected code, with the message when there is one, and lower the limit by what the smallest block takes. Verify with a browser check that the size shown rises when the box is ticked, and that content at the limit is refused with the number of bytes too many.

## 3. The Create page

- [x] 3.1 Add "Hide a message in the code" under the password (not for an animation): a message field, the second password field with its strength line, and the explanation behind "?". Refuse equal passwords and an empty second password. Verify with a browser check that a code is made with a message, that the first password opens the public text and the second the message in the Read page (upload and fake camera), that a third gives "Wrong password", and that equal passwords are refused.
- [x] 3.2 Document it in the README (what is hidden, what is not, the larger size) and update the test page's sentence that only it fills. Verify by reading both.

## 4. Phone check

- [x] 4.1 On the phone, scan a protected code made on the Create page with the first and with the second password, and a decoy, noting failures.
