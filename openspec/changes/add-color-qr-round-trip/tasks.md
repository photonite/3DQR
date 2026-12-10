# Tasks

## 1. Setup

- [x] 1.1 Create a Next.js App Router project with TypeScript in the project root, keeping `openspec/`; verify `npm run build` succeeds
- [x] 1.2 Add `qrcode`, `zxing-wasm`, Vitest and `pngjs`; verify `npm test` runs a placeholder test

## 2. Codec

- [x] 2.1 Implement payload framing, splitting, capacity limits and their errors; verify with unit tests covering padding, limits per level and empty input
- [x] 2.2 Implement the color table and layered image rendering; verify with tests that only table colors appear, finder patterns are black and white, and the quiet zone is present
- [x] 2.3 Implement color separation, layer decoding and header and checksum validation; verify the codec spec's round-trip and invalid-image scenarios pass
- [x] 2.4 Verify maximum-capacity round trips at all four levels pass after writing and re-reading a real PNG file; if the decoder fails, switch library and record it in design.md

## 3. Web UI

- [x] 3.1 Serve the decoder WASM file from the app; verify in the browser network panel that no third-party requests occur
- [x] 3.2 Build the generate screen with level choice, byte counter, preview, PNG download and errors; verify each generate and capacity scenario in the browser
- [x] 3.3 Build the read screen with PNG upload, text output and errors; verify each read scenario in the browser

## 4. Integration

- [x] 4.1 In a production build, download a maximum-size code and upload it again; verify the text matches and no request carries the data
- [x] 4.2 Write a README covering setup, the format and current limits; verify its commands run as written
