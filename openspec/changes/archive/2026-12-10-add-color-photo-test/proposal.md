# Proposal

## Why

Reading color QR codes with a camera depends on whether a camera can tell the colors apart, and at what square size. First photos of a screen showed 16 colors read at 99.2% on the 25 chart (against the colors as photographed), 76.9% on 57 and 24.4% on 97. Only 25 is good enough, and a 16-color code of that size holds 119 bytes, less than the 271 bytes of an easily read black and white code with 57 squares. Many errors on the denser charts do not resemble the true color, which points to where squares are sampled as much as to color confusion.

## What Changes

- Show test charts of known colored squares in several densities and two palettes (16 and 8 colors), each with a strip of its colors.
- Let the user upload a photo of a chart and click its four corner markers.
- Report how well each color is recognized and which colors are confused, against the fixed color table and against the strip as photographed.
- Try several improvements to the reading of the same photo and show each one's effect side by side.
- Report how many photo pixels each square got and where on the chart the errors fall.
- Let the user download the report, including what was read in every square.

Success means reading enough to beat 271 bytes: 16 colors at 33 squares or more, or 8 colors at 41 or more, with every layer's estimated codeword damage below 30%.

Out of scope for this change: reading color QR codes from photos, finding the chart automatically, live camera, and changing the code format or decoder.

## Capabilities

### New Capabilities

- `color-photo-test`: showing color test charts and measuring color recognition from photos of them.

### Modified Capabilities

None.

## Impact

- A page in the existing app and library code beside the codec. The codec and format are unchanged.
- No new runtime dependencies, backend or network use.
