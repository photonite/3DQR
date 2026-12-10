# 3DQR

An experiment in storing more data in a QR code by using 16 colors. Each module carries 4 bits instead of 1.

## Setup

Requires Node.js 22.12 or later.

```sh
npm install
npm run dev        # http://localhost:3000
```

Other commands:

```sh
npm test           # codec tests
npm run typecheck
npm run build      # production build
npm start          # serve the production build
```

Encoding and decoding run in the browser. Nothing you enter or upload is sent anywhere.

## Format (version 1)

Four ordinary QR codes of the same version and error correction level are stacked. A module's value is `layer0 + 2*layer1 + 4*layer2 + 8*layer3` (dark = 1) and picks a color from the table in [lib/color-qr/palette.ts](lib/color-qr/palette.ts). Where the layers agree, as in the finder patterns, the result is black and white.

The data is framed as `"CQ"`, format version (1 byte), length (2 bytes), CRC-32 (4 bytes), data. It is zero-padded to a multiple of 4 and split into four equal parts, one per layer.

| Error correction | Maximum data |
|---|---|
| L | 11,803 bytes |
| M (default) | 9,315 bytes |
| Q | 6,643 bytes |
| H | 5,083 bytes |

## Current limits

- Only PNG files produced by the generator are supported. Resized, recompressed, rotated, printed or photographed codes are not.
- There is no camera input or color calibration yet, and the colors have not been tested on screens or cameras.
- The UI generates codes from text only. The codec in `lib/color-qr` accepts any bytes.
- Data is neither compressed nor encrypted.
- The format is not compatible with ordinary QR readers or other color barcode standards.
