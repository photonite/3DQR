# Proposal

## Why

An uploaded photo is drawn at 95% of the window's width, so it is often taller than the screen, with the result somewhere below it. A generated PNG is not shown at all, so there is no sign of which file was read.

## What Changes

- Every uploaded image is shown, scaled to fit the space and the window's height.
- On wide screens the result appears beside the image; on narrow ones below it, as now.
- The app uses more of a wide screen, with the same width on every page.
- Marking corners works as before, on the smaller picture. The photo test is unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-web-ui`: how an uploaded image and its result are laid out.

## Impact

- The upload section, the shared corner picker and styles in `app/`. No change to reading.
