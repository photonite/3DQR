# Proposal

## Why

A code can carry a picture as a file, but the app only offers it for download. Seeing it, and seeing it on the code itself while scanning, shows what a code holds without saving anything.

## What Changes

- An image that was read is previewed in the upload result and in the scan result.
- The scanner gets a "Detect images" checkbox, off by default and remembered. When it is on and the code holds an image, the image is drawn over the code in the live picture, following it, with a button to download it.
- While such a preview is shown the camera stays on until the scanner is closed.
- Previewed types: PNG, JPEG, WebP and GIF. SVG stays text only.
- Out of scope: shrinking images on the Create page, video or audio, animated codes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-web-ui`: preview of received images.
- `color-qr-camera-scan`: the checkbox, the preview over the code, and when the camera stays on.

## Impact

- `app/` scanner, result views and reading workers; a small image-header reader and the geometry in `lib/`. No new dependencies.
- Builds on `improve-upload-view`, which gives the upload result its place.
- A code holds about 2.7 KB at the edge of what the phone can scan, so previewed pictures are thumbnails and icons.
