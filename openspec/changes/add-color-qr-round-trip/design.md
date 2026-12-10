# Design

## Context

There is no existing code. See proposal.md for motivation and the specs for required behavior.

## Goals / Non-Goals

**Goals:**
- A codec that is independent of React and testable in Node.
- A format that later camera work can build on without a redesign.

**Non-Goals:**
- Tolerating resized, recompressed, rotated or photographed images.
- Matching any existing color barcode standard (such as JAB Code).

## Decisions

### Four layered QR codes
Each of four layers is a standard QR code. A module's 4-bit value is `layer0 + 2*layer1 + 4*layer2 + 8*layer3`, where a dark module is 1. All layers use the same version and error correction level, so finder, timing and alignment patterns coincide and come out black and white.

Alternative: a custom symbology. It could avoid repeating overhead four times, but needs its own error correction, layout and locator.

### Payload framing and splitting
The payload is wrapped as `"CQ"` (2 bytes), format version `1` (1), data length (2, big-endian), CRC-32 of the data (4, big-endian), data. It is zero-padded to a multiple of 4 and cut into four equal consecutive parts, layer 0 first, each stored in byte mode. The encoder picks the smallest version that fits one part.

The header is what tells a color code apart from a black and white one, which would otherwise decode as four identical layers.

Capacity per level is four times the version 40 byte capacity (2953, 2331, 1663, 1273), minus the 9 byte header.

### Color table (format version 1)

| Value | Color | Value | Color |
|---|---|---|---|
| 0 | `#FFFFFF` white | 8 | `#8000FF` violet |
| 1 | `#808000` olive | 9 | `#FFFF00` yellow |
| 2 | `#00FFFF` cyan | 10 | `#0000FF` blue |
| 3 | `#008000` green | 11 | `#00FF00` lime |
| 4 | `#FF99CC` pink | 12 | `#FF00FF` magenta |
| 5 | `#FF8000` orange | 13 | `#FF0000` red |
| 6 | `#808080` gray | 14 | `#0080FF` azure |
| 7 | `#800000` maroon | 15 | `#000000` black |

White and black are fixed at 0 and 15. The other values were assigned by a search that favors similar-looking colors differing in few bits, so a future misread damages few layers. The closest pair, violet and blue, differs in one bit. The colors themselves have not been tested on screens or cameras.

### Decoding by color separation
Map every pixel to the nearest table color, build one black and white image per bit, and give each to a standard QR decoder. This needs no grid-locating code of our own.

Alternative: locate the grid and sample module centers. This will matter for camera input, but not for generated files.

### Libraries
- Encoding: `qrcode`, using its module matrix and byte mode.
- Decoding: `zxing-wasm` (reader), which returns raw bytes. Alternative: `jsQR`, smaller but less actively maintained.
- Tests: Vitest, with `pngjs` for PNG files in Node.

The codec works on RGBA pixel buffers. PNG reading and writing stay at the edges: canvas in the browser, `pngjs` in tests.

### Application
Next.js App Router with TypeScript, client components only for encoding and decoding. The codec lives in its own folder with no React imports.

## Risks / Trade-offs

- [The browser alters pixel colors through color management] → decode with color space conversion off; nearest-color matching absorbs small shifts.
- [The decoder fails on very large QR versions] → test maximum capacity round trips before building the UI.
- [`zxing-wasm` loads its WASM file from a CDN by default] → serve the file from the app itself.
- [Maximum-size codes (177 x 177 modules) will be very hard to read by camera] → acceptable here; practical sizes are a later experiment.
