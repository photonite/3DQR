# Design

## Context

The codec in `lib/color-qr` maps exact pixels to the nearest color of the table in `palette.ts`. The first version of the photo test is built: 16-color charts of 25, 57 and 97 squares, four-point mapping, a median over each square's central half, and nearest-RGB matching against the table and the strip. See proposal.md for motivation and first results.

## Goals / Non-Goals

**Goals:**
- Separate color errors from sampling errors.
- Measure each improvement on its own, on the same photo.
- Pure analysis code that is testable in Node with synthetic, distorted images.

**Non-Goals:**
- Automatic detection of the chart, or changing the codec.
- Changing the chart layout, which would make earlier photos unusable.

## Decisions

### Chart layout and content
One layout for all charts: white background, four black square markers whose centers form a rectangle, the color strip along the top, and the grid below it, all in the same area, so a denser chart has smaller squares. Content is a seeded shuffle of a balanced list. The seed is the size for 16 colors, as now, and the size plus 1000 for 8 colors.

Alternative: photograph a real color QR code. Its colors are not balanced and its black and white function patterns would flatter the result.

### 8-color palette
The corners of the RGB cube, as far apart as screen colors get. Values: 0 white, 1 yellow, 2 cyan, 3 lime, 4 magenta, 5 red, 6 blue, 7 black, so each of the 3 bits behaves like one printing ink.

### Mapping and sampling (baseline)
The user clicks marker centers in the order top left, top right, bottom right, bottom left, and a four-point homography maps chart coordinates to photo pixels. Each square and swatch takes the per-channel median over its central half. Classifiers use nearest RGB, against the table or the sampled strip.

### Improvements
Each is a separate switch over the baseline strip method, so its effect shows alone; "all" turns on every one. None may look at the expected colors.

| Method | Approach |
|---|---|
| Corner refinement | Move each click to the centroid of the connected dark area around it. If no dark area of plausible size is there, keep the click. |
| Local grid adjustment | In blocks of about 8 by 8 squares, pick the offset with the least color variation inside squares. Solve blocks from the corners inward, each searching 0.45 square around its solved neighbors, so larger drift can accumulate. Interpolate between blocks. |
| Smaller area | Sample the central 30% instead of 50%. |
| Bleed correction | Model a reading as `(1-a)*own + a*mean(neighbors)` and undo it. Choose `a` from 0 to 0.3 to minimize the distance of readings from their nearest reference. |
| Perceptual distance | Compare in CIE Lab instead of RGB. |
| Lighting correction | Estimate local white from the white margin around the grid, interpolate across the chart and divide it out of squares and strip. |

Alternative for drift: add alignment markers inside the chart. It needs a new layout; revisit if blind adjustment is not enough.

### Report
Per method: accuracy, per color, confusion counts and layers. Layer error rate is the share of squares where that bit is wrong. Codeword damage is `1 - (1 - p)^8`, labelled as a rough estimate (it assumes independent errors), next to the nominal recovery limits (L 7%, M 15%, Q 25%, H 30%). Region accuracy uses a 5 by 5 split of the grid. Pixels per square comes from the marked corners. The download stores each method's reading of every square.

### Photo color handling
Decode photos with the browser's default color conversion and orientation, so wide-gamut and rotated phone photos arrive as upright sRGB.

### Placement
Analysis code in `lib/color-test`, with no React imports. The UI is the `/photo-test` route.

## Results

First 8-color photos: one per size, of a curved screen, 4000 x 3000 pixels. The damage figure is the estimate for the worst layer.

| Chart | Strip | Best method | Estimated damage |
|---|---|---|---|
| 25 | 93.9% | 99.7% (perceptual distance) | 1% |
| 33 | 100% | 100% (all) | 0% |
| 41 | 98.5% | 99.7% (corner refinement) | 2% |
| 57 | 85.7% | 99.4% (grid adjustment) | 4% |
| 97 | 51.3% | 98.7% (all combined) | 10% |

- Position was the main problem on this screen: grid adjustment and corner refinement matter most for dense charts.
- The smaller sampled area made 57 worse (81.1%). Bleed and lighting correction had no real effect.
- 16 colors read 99.2%, 76.9% and 24.4% (25, 57, 97) with the strip method alone. They have not been retested with the other methods.
- These are chart readings. No color QR code has been decoded from a photo.

## Risks / Trade-offs

- [Methods are tuned until they suit these few photos] → fix their settings from synthetic tests, then judge them on new photos too.
- [Local grid adjustment finds no signal where neighbors share a color] → start each block from its neighbors and interpolate between blocks.
- [Analysis of the 97 chart becomes slow] → reuse samples between methods; show that work is in progress.
- [Screen moire and glare dominate the errors] → compare several photos; results describe screens, not print.
- [iPhone HEIC photos do not open in most browsers] → state that JPEG or PNG is required.
