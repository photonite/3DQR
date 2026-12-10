# Design

## Context

Version 1 layers four QR codes into 16 colors and reads only exact images. The photo test (`lib/color-test`) already has the chart layout, four-point mapping, corner refinement, grid adjustment and perceptual color distance. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Reuse the photo test's proven reading steps and the existing QR decoder.
- Testable in Node with synthetic tilted, curved and color-shifted photos.

**Non-Goals:**
- Automatic marker detection.
- A standard QR quiet zone around the grid; revisit if finder patterns are later used for detection.

## Decisions

### Format version 2
Three layers; module value `layer0 + 2*layer1 + 4*layer2` (dark = 1), with the 8 colors in the photo test's order (white 0, black 7). Same header as version 1 with version byte 2, padded to a multiple of 3. Capacity is three times the version 40 byte capacity minus the 9 byte header.

### Layout
Exactly the test chart's layout, with the code in the grid area, so refinement and mapping apply unchanged. The image grows with the code so that a module stays at least 8 pixels.

### One reading path
1. Map the markers (clicked, or their known positions for an exact image) and refine them.
2. Find the number of modules.
3. Adjust the grid, sample every module, and name colors against the strip in CIE Lab.
4. Redraw each of the 3 layers as a clean black and white QR image and give it to `zxing-wasm`.
5. Unframe and verify the checksum, as now.

A PNG is first tried with known marker positions, then as version 1. If neither works, the UI asks for the markers.

### Finding the number of modules
Estimate it from the width of the top left finder pattern, which sits next to a marker where the mapping is most accurate. Score how well each valid size matches the finder and timing patterns. Try the best sizes near the estimate, then the best of any size, until one decodes with a correct checksum. Using these patterns relies only on the QR structure, not on the data.

Alternative: ask the user for the size. They have no good way to know it.

### Grid adjustment
Reuse the blind adjustment, tried after reading as mapped. It follows a drift of up to about one square: on synthetic codes it failed beyond roughly 1.3. The screen in the test photos drifts 0.5 square on a 57 chart, so tests use twice that. For more strongly curved surfaces, locating with the known finder, timing and alignment patterns would be needed.

### Dropped methods
Smaller sampled area, bleed correction and lighting correction are not used: on the photos they hurt or changed nothing.

### Placement
Shared geometry and color code moves to `lib/vision`, used by `lib/color-qr` and `lib/color-test`. The corner marking UI is one component used by both screens.

## Risks / Trade-offs

- [Settings were judged on one screen and one photo per size] → verify with new photos of real codes.
- [The size is guessed wrong] → decoding fails safely through error correction and checksum.
- [Moving shared code changes the photo test] → its tests must pass unchanged in behavior.

## Real photo results (2026-12-10)

The user photographed three generated codes (error correction M) on their curved screen, uploaded each under Read, marked the four markers and reported that all read correctly.

| Photo | Text size | Modules |
| --- | --- | --- |
| `photos/real-photo-M-30b.jpg` | about 30 bytes | 21 |
| `photos/real-photo-M-300b.jpg` | about 300 bytes | 41 |
| `photos/real-photo-M-630b.jpg` | about 630 bytes | 57 |

Limits of this result: one screen, one camera and one photo per size. Codes above 57 modules and other error correction levels were not tried with a real camera. The photos are kept out of git.
