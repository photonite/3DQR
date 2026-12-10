# 3DQR

An experiment in storing more data in a QR code by using color. Each module carries 3 bits (8 colors) instead of 1.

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

- **Read** (`/`, the home page): scan a code with the camera, or upload an image of one.
- **Create** (`/generate`): turn text into a code, download it as a PNG, or show it full screen for another device to scan.

The two are in a bar at the bottom on phones and in the header on computers. The app follows the device's light or dark setting; the switch in the header can fix it to either, and the choice is remembered on that device. Codes are always shown on white.

## Reading a code from a photo

1. Create a code and show it on a screen with "Full screen".
2. Photograph it with all four black corner markers in the picture, filling as much of the frame as possible. Save as JPEG or PNG without shrinking it.
3. Upload the photo on the home page, under "Upload an image". The four markers are found and the code is read, whichever way up the photo is.
4. If the markers are not found or reading fails, click the center of each: top left, top right, bottom right, bottom left, as seen with the color strip at the top. "Start over" clears the marks.

Codes with up to 57 modules per side (630 bytes at error correction M) are the target. A screen's curve is followed up to a drift of about one module. Printed codes are untested.

## Scanning with a phone

Browsers open a camera only on `localhost` or over HTTPS. To scan with a phone on the same Wi-Fi:

1. Stop `npm run dev` if it is running, then run `npm run dev:phone`.
2. On the phone, open the `https://` address it prints. The certificate is self-signed, so the browser warns once: choose "Advanced", then proceed.
3. Tap "Scan with camera" and allow access. If the browser never asks, check that the browser app has the camera permission in the phone's settings.
4. Point the camera at a code on another screen, with all four corner markers in the picture, and hold steady.
5. The result appears over the page, to copy or to scan again.

On a phone the camera picture fills the screen, with the browser's bars hidden where the browser can do that (iPhone Safari cannot). Its edges are cut off to fit, but the whole frame is read. Close it with the button at the top or the phone's back action.

While `dev:phone` runs, anyone on the network can open the app. The certificate is kept in `certificates/`, which git ignores. If the machine has several network addresses, set `PHONE_HOST` to the one to use.

Each video frame is read on its own, so a code has to be readable in a single frame. On one Android phone, codes of up to 89 modules (about 1,600 bytes at error correction M) were read from a screen in 0.5 to 7 seconds.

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

## Format (version 2)

Three ordinary QR codes of the same version and error correction level are stacked. A module's value is `layer0 + 2*layer1 + 4*layer2` (dark = 1) and picks one of white, yellow, cyan, lime, magenta, red, blue or black ([lib/color-qr/palette.ts](lib/color-qr/palette.ts)). Where the layers agree, as in the finder patterns, the result is black and white. The image also carries a strip of the 8 colors, which the reader compares against, and four corner markers.

The data is framed as `"CQ"`, format version (1 byte), length (2 bytes), CRC-32 (4 bytes), data. It is zero-padded to a multiple of 3 and split into three equal parts, one per layer.

| Error correction | Maximum data |
|---|---|
| L | 8,850 bytes |
| M (default) | 6,984 bytes |
| Q | 4,980 bytes |
| H | 3,810 bytes |

PNG files in the earlier 16-color format (version 1) still open; photos of them cannot be read.

## Current limits

- All four corner markers must be in the picture. Many dark squares around the code can keep them from being found.
- Scanning with a phone needs the development server; the production server has no HTTPS.
- Photo reading has been designed around a screen. Printed codes are untested.
- The UI generates codes from text only. The codec in `lib/color-qr` accepts any bytes.
- Data is neither compressed nor encrypted.
- The format is not compatible with ordinary QR readers or other color barcode standards.
