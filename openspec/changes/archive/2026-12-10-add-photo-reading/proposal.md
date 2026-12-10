# Proposal

## Why

The app can only read color QR codes from the exact PNG it generated. Photo tests showed that 8 colors can be told apart on a curved screen at 25 to 97 squares per side, while 16 colors have not been shown to work beyond 25. The next step is to read a real code from a photo.

## What Changes

- **BREAKING** The generator makes a new format, version 2: 8 colors (3 layers) with a printed color strip and four corner markers. It no longer makes 16-color codes.
- 16-color (version 1) PNG files still open.
- Read a version 2 code from an uploaded photo after the user clicks its four corner markers, without being told the code's size.

Out of scope for this change: finding the markers automatically, live camera, printed paper, and reading 16-color codes from photos.

Success means a photo of a code with up to 57 squares per side, on the user's screen, returns exactly the text that was entered.

## Capabilities

### New Capabilities

- `color-qr-photo-reading`: recovering the data of a color QR code from a photo.

### Modified Capabilities

- `color-qr-codec`: the format changes from 16 colors to 8, with a color strip and corner markers; capacities change.
- `color-qr-web-ui`: the read screen accepts photos and asks for the corner markers.

## Impact

- `lib/color-qr` (format, encoder, decoder) and the generate and read screens.
- Reading code now in `lib/color-test` is shared with the codec; the photo test behaves as before.
- No new dependencies, backend or network use.
