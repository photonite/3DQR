# Proposal

## Why

The app is a single unstyled page that grew with each experiment. Scanning, the main use on a phone, sits in a small box among the other controls. Before adding files and compression, it needs a clear structure and a modern, responsive look.

## What Changes

- Reading (scan and upload) becomes the home page; generating moves to its own page. The photo test keeps its address.
- Shared header, navigation (bottom bar on phones, top bar on wider screens) and footer.
- A new visual style, with light and dark themes that follow the device by default and a switch to override it.
- Scanning fills the phone's whole screen, without the browser's bars where possible, with viewfinder brackets, a close button and a result sheet with copy.
- The app's icon in light and dark versions, in the header and on the browser tab.
- The generated code can be shown full screen.
- Animations for scanning, results and page changes, reduced when the device asks for less motion.
- Reading logic, the image format and the downloaded image do not change.
- Out of scope: files and compression, hosting, installable app, changes to the photo test beyond the shared look.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-web-ui`: separate pages, navigation, responsive layout, themes, full-screen code and motion.
- `color-qr-camera-scan`: full-screen scanning on phones and acting on a result.

## Impact

- `app/` pages, components and styles, and two icon files in `public/`. No new dependencies.
