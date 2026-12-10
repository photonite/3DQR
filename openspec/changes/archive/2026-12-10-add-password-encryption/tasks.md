# Tasks

## 1. Encryption in the codec

- [x] 1.1 Encrypt in packing and add decryption with a key cache; verify with unit tests for round trips of text and files, wrong and missing password, altered bytes and flags, differing bytes on repeat, composed and decomposed passwords, and capacity at the limit with the 44 bytes
- [x] 1.2 Return encrypted codes from every reader as locked results; verify that images and photos of encrypted codes give locked results and that all existing tests pass

## 2. Create page

- [x] 2.1 Add the password checkbox, field with show/hide, size count, no-recovery note and secure-address message; verify in the browser, including over plain HTTP, that the downloaded code opens only with the password
- [x] 2.2 Add the strength rating, loaded on demand; verify that "Password1!" is rated weak, a long phrase strong, and that nothing is loaded while the box is unticked
- [x] 2.3 Document protecting a code in the README; verify it matches the page

## 3. Reading and scanning

- [x] 3.1 Add the Read page's password checkbox, locked results and unlock field for uploads; verify in the browser with no, wrong and right password, and that nothing is stored or sent
- [x] 3.2 Handle protected codes in the scanner and its result; verify with a fake camera, including that the camera is released
- [x] 3.3 Preview protected pictures and compare encrypted bytes on re-reads; verify with a fake camera that an unchanged code derives no new key and that a replaced code updates
- [x] 3.4 Document reading protected codes in the README; verify it matches the app

## 4. Phone

- [x] 4.1 The user tries it on the phone: time to unlock, and whether the preview still follows well; record the result in design.md
