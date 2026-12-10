# Proposal

## Why

A standard QR code stores one bit per module. This experimental project tests how much more data fits when each module is one of 16 colors (4 bits). Before dealing with cameras, we need to prove that data survives a round trip through a generated image file.

## What Changes

- Add a 16-color QR format: four ordinary QR codes stacked into one color image, using a fixed color table.
- Encode data to a color PNG and decode that PNG back to the original data, byte for byte.
- Add a Next.js/React web UI to generate a color QR code from text and to read an uploaded PNG, running entirely in the browser.

Out of scope for this change: camera capture, finding a code in a photo, color calibration, printing, and encryption or compression of the data.

## Capabilities

### New Capabilities

- `color-qr-codec`: the 16-color QR format, and encoding and decoding between data and image.
- `color-qr-web-ui`: browser screens for generating and reading color QR code images.

### Modified Capabilities

None.

## Impact

- New Next.js application with TypeScript; there is no existing code.
- New dependencies for QR encoding, QR decoding and testing (see design.md).
- No backend, database or external service.
