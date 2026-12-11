# Proposal

## Why

Scanning reads one camera frame at a time, and a frame that cannot be read costs seconds: about 1.2 s for a 121-square code on a development computer, and 5 s on every fifth. Most frames while aiming are such frames. Fitting more data into codes depends on reading more frames a second.

## What Changes

- A scan test page that runs the readers on the phone's live camera and reports, per camera picture size, how long each step takes and what was read. It comes first, because every timing so far is from still pictures on a computer.
- A faster way of reading frames: each camera channel is taken as one of the code's three black-and-white QR layers, after the colors are corrected against the code's color strip, and read by the QR decoder already in the app.
- Scanning stops working on a frame as soon as a layer cannot be read, keeps layers read in earlier frames, and uses a smaller camera picture.
- The present reader stays, as the fallback and for uploaded images.

What the scanner gets from the second and third points depends on what the test page shows on the phone.

## Capabilities

### New Capabilities

- `color-scan-test`: measuring on a device how fast and how reliably codes are read from its camera.

### Modified Capabilities

- `color-qr-camera-scan`: how quickly an unreadable frame is left behind, and reading a code from more than one frame.

## Impact

- A new page, a new reading module beside the present one, the background reader and the scanner.
- No new dependency and no change to the code format: existing codes are read as before.
- Uploading, creating and the color photo test are unchanged.
