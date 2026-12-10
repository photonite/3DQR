# Proposal

## Why

The point of the project is to store more in a code, and the app only stores typed text, byte for byte. Compressing the content fits roughly twice as much prose or source into the same code, and files make codes useful for more than text.

## What Changes

- Content is compressed when that makes it smaller, and stored as it is otherwise.
- A code can carry one file with its name; the Create page offers text or a file.
- Reading offers a file as a download under its name, and shows it too when it is text.
- The Create page shows the original and stored sizes, and says when a code may be too large to scan with a camera.
- New format version 3. **BREAKING**: codes made after this change do not open in older versions of the app. Codes made before still open.
- The largest stored content is one byte smaller at each error correction level.
- Out of scope: several files in one code, folders, encryption, animated codes, hosting.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-codec`: format version 3, compression, files, capacity of stored bytes, reading version 2.
- `color-qr-web-ui`: choosing a file, sizes, the scanning warning, receiving a file.
- `color-qr-camera-scan`: a scanned file can be downloaded.
- `color-qr-photo-reading`: photos of both version 2 and version 3 codes are read.

## Impact

- `lib/color-qr` (format, payload packing, return type of decoding), the reading worker, the Create page and result views, tests and README.
- No new dependencies: the browser's and Node's built-in compression.
