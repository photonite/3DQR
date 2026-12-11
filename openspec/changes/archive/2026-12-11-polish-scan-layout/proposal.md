# Proposal

## Why

Fixes made after `own-qr-markers` changed what users see and what a code image contains, and no spec records them: the code image had uneven finder-pattern lines, a strip narrower than the grid and unequal white margins, and the desktop scanner shared its panel with controls it did not need.

## What Changes

- Every square of a generated code is a whole number of pixels, so all lines of a finder pattern have the same width.
- The color strip is as wide as the grid, and the white around the strip and the grid is the same on all four sides, narrower than the QR standard's four squares.
- On a desktop screen the camera picture takes the full width of the panel, and the upload button and the password field are hidden while the camera is open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-codec`: the drawing of the code image.
- `color-qr-camera-scan`: the desktop scanner's layout.

## Impact

- Already built: the image drawing, the shared strip position and the scanner styles. The strip position is shared with the test chart, whose images move slightly. Codes made earlier still read.
