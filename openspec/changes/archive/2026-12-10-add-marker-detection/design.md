# Design

## Context

`readFromCorners` already reads a photo from four marker positions, refines them and works at any orientation, because it maps chart coordinates through those four points. Detection only has to supply them in the right order. A marker is a black square, 0.04 of the distance between markers, with white around it. Many code modules look much the same; at 21 modules a module is about marker sized. See proposal.md for motivation.

A throwaway measurement on the user's photos (dark square blobs with a light surround, no color check) found 9 to 63 candidates per photo and the right four in all three real codes, but missed a marker in two of the five test charts, which show the markers clearly. The cause was not established; a fixed brightness limit for the surround is suspected.

## Goals / Non-Goals

**Goals:**
- Find the markers in all eight of the user's photos (three codes, five 8-color charts).
- Add at most about a second to reading a 12 megapixel photo.

**Non-Goals:**
- Inferring a hidden marker from the other three.
- Several codes in one photo, mirrored images, a live camera.

## Decisions

### Own detector instead of the QR library
The library can only report a position after it has read a symbol, and the color layers are not readable from the photo directly. The markers are simple enough to find with thresholding and connected areas, with no new dependency.

### Candidates
Work on a reduced copy (long side about 1400 pixels). A pixel is dark relative to the mean of its neighborhood, so that uneven lighting does not matter. Keep connected dark areas that are square: nearly equal second moments in all directions and an area matching those moments. A bounding box test is rejected, because a square turned by 45 degrees fills only half its box. Require a surround that is clearly lighter than the area itself, compared locally and not against a fixed level, and nearly colorless. The color test removes most black modules inside a code: on the user's photos it cut up to more than 120 candidates to at most 24, and detection from seconds to under 0.2 s.

### Choosing four
Consider groups of four candidates of similar size that form a convex quadrilateral whose side lengths fit the marker size (side about 25 marker widths) within what perspective allows. If there are very many candidates, limit the search by size groups.

### Deciding by what lies between the markers
For each group and each of its four rotations, accept only if:

- the seven colored swatches and the white one differ from each other, and the last is dark and gray;
- the margin around the code is white, like the strip's white;
- color reaches all four sides of where the grid should be.

Swatches are compared with each other, not with nominal colors, which tolerates color casts. The black swatch is not required to be the darkest: in the user's photos blue is darker than black. The side test was added because a dark screen edge and look-alike squares on a light wall passed without it; its limit is low (5%) because finder patterns leave little color on two sides of the smallest codes. Among passing groups the one whose grid is most filled with color wins.

Finder patterns are not checked: test charts have none, so they serve as extra test photos. The checksum in the reader remains the final guard. Only the best group is read, because a failed reading can take several seconds.

### Flow
Exact image, then detection, then manual marking. Detected points are placed in the same corner picker as clicks, so reading, failure and "Start over" behave as they do today. After a failed reading the marks are cleared and the user clicks.

## Risks / Trade-offs

- [Settings fitted to eight photos from one screen and camera] → synthetic tests with rotation, tilt, curve, color cast, uneven light and dark clutter; the user tries new photos.
- [Moiré or glare splits or merges a marker] → manual marking remains.
- [Strongly colored lighting makes two swatches alike] → detection fails and the user clicks.
- [Detection runs on the main thread] → work on the reduced copy; moving reading to a worker is a later change.
- [Hundreds of marker-like squares around the code] → only the 120 most square candidates are considered, so the markers can be missed; manual marking remains.

## Results (2026-12-10)

On the user's eight photos (decoded from JPEG on this machine, detection timed in Node):

| Photo | Markers found | Time | Read |
| --- | --- | --- | --- |
| real code, 30 bytes | yes | 0.11 s | 30 bytes |
| real code, 300 bytes | yes | 0.10 s | 300 bytes |
| real code, 630 bytes | yes | 0.19 s | 630 bytes |
| test charts 25, 33, 41, 57, 97 | yes, all five | 0.08 to 0.09 s | not codes |

For the real codes the corners agree with positions marked by eye. For the charts they were judged by their consistent positions and marker sizes.

Synthetic stress run of 80 random angles, tilts and code sizes, half with clutter: 2 not found (curved or strongly keystoned), none with wrong corners, and no detection in any of the 80 with one marker covered.

In a production build in headless Chrome, the three real photos were read with no clicks, 1.7 to 2.0 s from upload to text.

### New photos

The user uploaded new photos under Read and reported that it works. One is `photos/real-photo-M-634b-rotated.jpg`: turned, taken at an angle, with other page content around the code. Checked again in Node, its markers were found in 0.10 s and all 634 bytes were read.

This is still one screen and one camera. The photos are kept out of git.
