# 3DQR

An experiment in storing more data in a QR code by using color. Each module carries 3 bits (8 colors) instead of 1, and the content is compressed.

## Setup

Requires Node.js 22.12 or later.

```sh
npm install
npm run dev        # http://localhost:3000
npm run dev:phone  # HTTPS on the local network, for scanning with a phone
```

Other commands:

```sh
npm test           # codec tests
npm run typecheck
npm run build      # production build
npm start          # serve the production build
```

Encoding and decoding run in the browser. Nothing you enter or upload is sent anywhere.

## The app

- **Read** (`/`, the home page): two large buttons, to scan a code with the camera or to upload an image of one. An image can also be dropped anywhere on the panel; **Clear** removes it again.
- **Create** (`/generate`): turn text or a file into a code, download it as a PNG, or show it full screen for another device to scan. It starts with a text box, whose characters are counted; **Upload or drop a file**, or dropping one on the panel, puts a file in its place, and a bar shows how full the code is.

**?** buttons explain the settings. Password fields have an eye to show what was typed, and are kept from looking like a sign-in to password managers.

The two are in a bar at the bottom on phones and in the header on computers. The app follows the device's light or dark setting; the switch in the header can fix it to either, and the choice is remembered on that device. Codes are always shown on white.

## Text, files and size

A code carries either text or one file with its name. The content is compressed when that makes it smaller: prose and source code often shrink to less than half, while very short text, photos, zip archives and PDFs gain little or nothing. The limit applies to what is stored, so the Create page shows both sizes. Content over 10,000 bytes is refused.

Reading a file offers it as a download under its name, and shows it too if it is text. The app never opens or runs what a code contains. Characters that could make a name point into a folder or disguise its extension are removed.

A PNG, JPEG, WebP or GIF picture, recognized by its bytes, is also shown (up to 4096 pixels wide or high; SVG stays text). Since so little fits in a code that a phone can scan, these are icons and thumbnails.

With **Detect images** ticked in the scanner, a code holding a picture is not closed over by a result: the camera stays on, the picture is drawn over the code and follows it, and a button below downloads it.

Codes of more than 89 squares per side get a warning on the Create page, as they may be hard to scan with a camera. Uploading the PNG still works.

## Animations, for more data

Content over what one code holds, up to 100,000 bytes, can be made into an **animation of codes**: tick **Animation of codes** on the Create page. The content is split over many codes of 85 squares per side that play one after another, 2 a second by default (the Speed choice offers 1 and 4), as a GIF that the page shows and that you can download. Each code carries a mix of the blocks of the content, so the scan does not need them in order or all of them: it collects the codes it can read, the reading goes on over later rounds, and it stops by itself when the whole is complete and checked. Scan an animation with the camera on the Read page; reading an animation from an uploaded file is not supported. A password protects the whole animation. The largest animations take about 140 codes a round (70 s at the default speed) and a GIF of several megabytes.

## A hidden message

A code protected with a password can hide a second message. On the Create page, tick **Protect with a password**, then **Hide a message in the code**, and give the message and its own password, which must differ from the first. The public content is as always. After it, every layer is filled to the last byte it can hold: with the hidden message, locked by the second password, and random bytes after it. A protected code with no hidden message is a decoy, filled with random bytes, so that the two cannot be told apart by their bytes. The page `/stego-test` compares a secret with a decoy and lets you choose the room.

Reading takes one password, on the Read page, the camera scan or the unlock form: it is tried on the public content, then on the hidden message, and "Wrong password" is the only answer when neither opens, whether or not a message is there.

What is hidden is the message, not that the code is locked, and not that this app made it: the fill is what this app does to a protected code, so the message is hidden among such codes, not among all QR codes. Every protected code is larger by the fill (at least 47 bytes) and by the message, and a larger code is harder to read. Codes made before this, and animations, have no fill and cannot hide a message.

## Passwords

Tick **Protect with a password** on the Create page to encrypt the content and any file name. The page rates the password, taking account of common words and patterns, and warns about a weak one without refusing it. Anyone with the image of a code can keep guessing its password for as long as they like, so a long, unusual one matters. There is no way to recover a lost password.

To read such a code, tick **This code has a password** on the Read page before scanning or uploading. Without the right password the result only says that the code is encrypted, with a field to unlock it there, so a code does not have to be scanned again. With the password entered first, a protected picture is also previewed over its code. The password is never stored or sent, and is gone when the page is reloaded.

Encryption is AES-256-GCM with a key derived by PBKDF2-SHA-256 (600,000 rounds), from the browser's own cryptography, and takes 44 bytes of a code. It does not hide that a code is encrypted, how large its content is or whether it is a file. Passwords need HTTPS or the same machine (`localhost`).

## Reading a code from a photo

1. Create a code and show it on a screen with "Full screen".
2. Photograph it with the whole code and the color strip above it in the picture, filling as much of the frame as possible. Save as JPEG or PNG without shrinking it.
3. Upload the photo on the home page, under "Upload an image". The code is found by its three square corner patterns and read, whichever way up the photo is. The photo is shown whole, with the result beside it on a wide screen. If reading fails, the photo stays with an error; try a sharper one.

Codes with up to 57 modules per side (630 bytes at error correction M) are the target. A screen's curve is followed up to a drift of about one module. Printed codes are untested.

## Scanning with a phone

Browsers open a camera only on `localhost` or over HTTPS. To scan with a phone on the same Wi-Fi:

1. Stop `npm run dev` if it is running, then run `npm run dev:phone`.
2. On the phone, open the `https://` address it prints. The certificate is self-signed, so the browser warns once: choose "Advanced", then proceed.
3. Tap "Scan with camera" and allow access. If the browser never asks, check that the browser app has the camera permission in the phone's settings.
4. Point the camera at a code on another screen, with the whole code and the strip above it in the picture, and hold steady.
5. The result appears over the page, to copy or to scan again.

On a phone the camera picture fills the screen, with the browser's bars hidden where the browser can do that (iPhone Safari cannot). Its edges are cut off to fit, but the whole frame is read. Close it with the button at the top or the phone's back action.

While `dev:phone` runs, anyone on the network can open the app. The certificate is kept in `certificates/`, which git ignores. If the machine has several network addresses, set `PHONE_HOST` to the one to use.

The camera is asked for 1440p. Each frame is cut into its three color channels, each read as a black-and-white QR code by the decoder after the colors are corrected against the code's color strip; layers read in one frame are kept for the next, so a code can be put together from several frames. A frame that cannot be read is left behind within about 0.1 s, and every eighth frame with a located code is also tried by the older reader, which reads each square on its own.

On one Android phone (Brave, development build), a code of 121 modules (about 3,000 bytes at error correction M) was read in about 1.7 seconds and about two frames in a second were read. Codes of 169 modules were not read at all.

The **scan test** (`/scan-test`, linked from the color photo test) shows a test code of 53, 85, 121 or 169 modules, and times reading it with the camera of another device: the readers, the picture asked of the camera and the reduction can be chosen, and the report can be copied. On the development server only, every finished run is also stored by itself, as one line of JSON in `logs/test-runs.jsonl` (ignored by git): the settings, the summary, and the timings and flags of every frame, with no code content and no pictures. A production build has no such route and sends nothing. Delete the file whenever you like.

## Color photo test

Measures which of 16 or 8 colors can still be told apart in a photo of a screen. Open `/photo-test` (linked at the bottom of every page).

1. Choose the number of squares per side and the number of colors. Set the screen brightness you want to test and avoid reflections.
2. Photograph the chart so that all four black corner markers are in the picture and it fills as much of the frame as possible.
3. Save the photo as JPEG or PNG, without shrinking it. iPhones save HEIC by default: set Settings > Camera > Formats to "Most Compatible".
4. Keep the same chart selected, upload the photo, and click each marker: top left, top right, bottom right, bottom left. The color strip is at the top.
5. Check that the drawn grid lines up with the squares. If not, use "Start over".
6. Read the report and download it to compare photos. Dense charts take a few seconds.

The report compares reading methods side by side:

| Method | What it does |
|---|---|
| Fixed table | Matches each square against the official colors |
| Strip | Matches against the colors as your camera saw them. All methods below build on this one |
| Corner refinement | Moves your clicks to the centers of the markers |
| Grid adjustment | Finds where squares really are, area by area |
| Smaller area | Samples only the middle of each square |
| Bleed correction | Removes color mixed in from neighboring squares |
| Perceptual distance | Compares colors in CIE Lab instead of RGB |
| Lighting correction | Evens out brightness using the white around the grid |
| All combined | Everything above together |

No method uses the chart's expected colors. "Damaged codewords" estimates how much damage the worst of the stacked QR codes would take, to compare with what error correction can recover. A black and white code of 57 squares holds 271 bytes; to beat that, 16 colors must work at 33 squares or more, and 8 colors at 41 or more.

## Format (version 4)

Three ordinary QR codes of the same version and error correction level are stacked. A module's value is `layer0 + 2*layer1 + 4*layer2` (dark = 1) and picks one of white, yellow, cyan, lime, magenta, red, blue or black ([lib/color-qr/palette.ts](lib/color-qr/palette.ts)). Where the layers agree, as in the finder patterns, the result is black and white. The image also carries a strip of the 8 colors, which the reader compares against, above the grid. There are no corner markers: the reader finds the code by the finder patterns of its layers, and the white around the grid is only 2 squares wide (the QR standard names 4, and the decoder copes with less), so the grid takes most of the picture (about 97% of its width at 121 squares). Codes of versions 2 and 3, which have four corner markers, are found the same way and the markers are ignored.

The data is framed as `"CQ"`, format version (1 byte), flags (1 byte: 1 = compressed with deflate, 2 = a file), length (2 bytes), CRC-32 (4 bytes), stored bytes. For a file, the content before compression is the name's length (1 byte), the name in UTF-8 and the file. The frame is zero-padded to a multiple of 3 and split into three equal parts, one per layer.

| Error correction | Maximum stored |
|---|---|
| L | 8,849 bytes |
| M (default) | 6,983 bytes |
| Q | 4,979 bytes |
| H | 3,809 bytes |

Codes of versions 2 and 3 (version 2 has no compression and files) still open and scan. PNG files in the earlier 16-color format (version 1) still open; photos of them cannot be read.

## Current limits

- The whole code and the strip above it must be in the picture, and the three square corner patterns must be seen. There is no way to mark corners by hand.
- Scanning with a phone needs the development server; the production server has no HTTPS.
- Photo reading has been designed around a screen. Printed codes are untested.
- A code holds one file at most; there are no folders or multi-code sequences.
- Data is not encrypted: anyone who can see a code can read it.
- The format is not compatible with ordinary QR readers or other color barcode standards.
