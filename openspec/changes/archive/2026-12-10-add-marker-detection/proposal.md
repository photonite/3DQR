# Proposal

## Why

Reading a photo needs four precise clicks in a fixed order. This is the main friction in using the codes, and a live camera, planned later, cannot work without finding the markers by itself.

## What Changes

- The corner markers are found automatically in an uploaded photo, in any rotation, and the code is read without clicking.
- Manual marking remains for photos where the markers are not found or the reading fails.
- The generated image and format version 2 do not change.
- Out of scope: live camera, automatic detection on the photo test page, photos with a marker hidden or outside the picture, mirrored images.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-photo-reading`: adds finding the corner markers and their order in a photo.
- `color-qr-web-ui`: a photo is read without marking when the markers are found.

## Impact

- New marker detection in `lib/color-qr`, using the sampling in `lib/vision`.
- `app/Read.tsx` runs detection before asking for clicks.
- No new dependencies. Format and saved images are unaffected.
