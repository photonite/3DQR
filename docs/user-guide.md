# User guide

- [Reading and creating](#reading-and-creating)
- [Text, files and size](#text-files-and-size)
- [Passwords](#passwords)
- [Animations, for more data](#animations-for-more-data)
- [A hidden message](#a-hidden-message)

## Reading and creating

- **Read** (`/`, the home page): two large buttons, to scan a code with the camera or to upload an image of one. An image can also be dropped anywhere on the panel; **Clear** removes it again. For how to photograph or scan a code well, see [Phone testing](phone-testing.md).
- **Create** (`/generate`): turn text or a file into a code, download it as a PNG, or show it full screen for another device to scan. It starts with a text box, whose characters are counted. **Upload or drop a file**, or dropping one on the panel, puts a file in its place. A bar shows how full the code is.

**?** buttons explain the settings. Password fields have an eye to show what was typed, and are kept from looking like a sign-in to password managers.

The two pages are in a bar at the bottom on phones and in the header on computers. The app follows the device's light or dark setting; the switch in the header can fix it to either, and the choice is remembered on that device. Codes are always shown on white.

Reading a photo of a code:

1. Create a code and show it on a screen with **Full screen**.
2. Photograph it with the whole code and the color strip above it in the picture, filling as much of the frame as possible. Save as JPEG or PNG without shrinking it.
3. Upload the photo on the home page, under **Upload an image**. The code is found by its three square corner patterns and read, whichever way up the photo is. The photo is shown whole, with the result beside it on a wide screen. If reading fails, the photo stays with an error: try a sharper one.

Codes with up to 57 squares per side (630 bytes at error correction M) are the target for photos. A screen's curve is followed up to a drift of about one square. Printed codes are untested.

## Text, files and size

A code carries either text or one file with its name. The content is compressed when that makes it smaller: prose and source code often shrink to less than half, while very short text, photos, zip archives and PDFs gain little or nothing. The limit applies to what is stored, so the Create page shows both sizes. Content over 10,000 bytes is refused for a single code (100,000 for an animation).

Reading a file offers it as a download under its name, and shows it too if it is text. The app never opens or runs what a code contains. Characters that could make a name point into a folder or disguise its extension are removed.

A PNG, JPEG, WebP or GIF picture, recognized by its bytes, is also shown (up to 4096 pixels wide or high; SVG stays text). Since so little fits in a code that a phone can scan, these are icons and thumbnails.

With **Detect images** ticked in the scanner, a code holding a picture is not closed over by a result: the camera stays on, the picture is drawn over the code and follows it, and a button below downloads it.

Codes of more than 89 squares per side get a warning on the Create page, as they may be hard to scan with a camera. Uploading the PNG still works.

| Error correction | Maximum stored in one code |
|---|---|
| L | 8,849 bytes |
| M (default) | 6,983 bytes |
| Q | 4,979 bytes |
| H | 3,809 bytes |

Higher levels cope better with glare and damage but hold less.

## Passwords

Tick **Protect with a password** on the Create page to encrypt the content and any file name. The page rates the password, taking account of common words and patterns, and warns about a weak one without refusing it. Anyone with the image of a code can keep guessing its password for as long as they like, so a long, unusual one matters. There is no way to recover a lost password.

To read such a code, tick **This code has a password** on the Read page before scanning or uploading. Without the right password the result only says that the code is encrypted, with a field to unlock it there, so a code does not have to be scanned again. With the password entered first, a protected picture is also previewed over its code. The password is never stored or sent, and is gone when the page is reloaded.

Encryption is AES-256-GCM with a key derived by PBKDF2-SHA-256 (600,000 rounds), from the browser's own cryptography, and takes 44 bytes of a code. It does not hide that a code is encrypted, how large its content is or whether it is a file. Passwords need HTTPS or the same machine (`localhost`).

## Animations, for more data

When the content is more than one code holds, up to 100,000 bytes, tick **Animation of codes** on the Create page. The option appears only for content that is too large for one code.

- The content is split over many codes of 85 squares per side that play one after another, as a GIF that the page shows and that you can download. The **Speed** choice offers 1, 2 (the default) and 4 codes a second.
- Each code carries a mix of the blocks of the content, so the scan does not need them in order, or all of them. It collects the codes it can read, the reading goes on over later rounds, and it stops by itself when the whole is complete and checked.
- Scan an animation with the camera on the Read page and keep the camera on the screen. Progress shows as "Animation: X of Y codes". Reading an animation from an uploaded file is not supported; a single code downloaded from it says it is one frame of an animation.
- A password protects the whole animation, and the scan asks for it once, after the content is whole.
- The largest animations take about 140 codes a round (70 s at the default speed) and a GIF of several megabytes. If scanning is hard, a slower speed helps.

## A hidden message

A code protected with a password can hide a second message. On the Create page, tick **Protect with a password**, then **Hide a message in the code**, and give the message and its own password, which must differ from the first.

- The public content is as always. After it, every layer is filled to the last byte it can hold: with the hidden message, locked by the second password, and random bytes after it.
- A protected code with no hidden message is a decoy, filled with random bytes, so that the two cannot be told apart by their bytes. The page `/stego-test` compares a secret with a decoy and lets you choose the room.
- Reading takes one password, on the Read page, the camera scan or the unlock form. It is tried on the public content, then on the hidden message. "Wrong password" is the only answer when neither opens, whether or not a message is there.

What is hidden is the message, not that the code is locked, and not that this app made it. The fill is what this app does to a protected code, so the message is hidden among such codes, not among all QR codes. Every protected code is larger by the fill (at least 47 bytes) and by the message, and a larger code is harder to read. Codes made before this feature, and animations, have no fill and cannot hide a message.
