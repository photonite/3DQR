# Proposal

## Why

Reading a code still means taking a photo and uploading it. Pointing a phone at the code is how people expect to use one. Markers are now found automatically, and shrunken copies of real photos read down to video-like sizes, so a live scan looks feasible.

## What Changes

- A "Scan with camera" button on the main page reads a code from the rear camera's live picture and stops at the first successful read.
- Reading runs in the background, so the page stays responsive during a scan and during a failed upload.
- A command serves the development app over HTTPS on the local network, so that a phone can use its camera.
- Upload and manual marking stay as they are.
- Out of scope: combining several frames, torch and zoom controls, hosting the app publicly, camera scanning on the photo test page.

## Capabilities

### New Capabilities

- `color-qr-camera-scan`: reading a code from a live camera picture.

### Modified Capabilities

- `color-qr-web-ui`: the page stays responsive while reading, and camera pictures are never sent anywhere.

## Impact

- New scan component and background worker in `app/`; the read screen's reading moves into the worker.
- `lib/color-qr` gets a way to limit the effort spent on one video frame.
- New script to start the development server with a self-signed certificate; `certificates/` is ignored by git.
- No new dependencies. The image format does not change.
