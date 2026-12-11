## Context

See proposal.md - Why. Today the four black markers are found by `lib/color-qr/detect.ts` and give a full perspective mapping. That mapping places the color strip for the per-channel correction, crops the picture to the code, and places the preview and the live brackets. The grid itself carries three QR finder patterns, black in every layer, and the QR decoder reads each corrected channel by its own patterns.

## Goals / Non-Goals

**Goals:** more of the image for the grid; codes of earlier versions still read; one locator instead of two ways of finding a code; a measured reason before the format changes.

**Non-Goals:** the photo test's chart tools; changing the layer scheme, the palette or capacity.

## Decisions

- **Two steps, measuring first.** Step one adds a locator by finder patterns and a scan test choice to use it on today's codes. Step two, the new layout, is done only if step one reads about as well on tilted phone shots. This is how faster-scanning was done. Alternative: build the format first, rejected because it risks a format nobody can read well.
- **Locator.** Find the three finder patterns in a gray picture by their 1:1:3:1:1 runs, then take the module size from their width and the grid's side from the distance between the top two. The strip's place follows as a fixed number of modules from the grid, so the number of squares need not be known beforehand. Alternative: find the strip first, rejected because it is a weaker mark than the finders.
- **Mapping.** The decoder reports the symbol's four corners, the bottom right being estimated from the alignment pattern, and the locator takes the chart's four marker places from them. The decoder itself still corrects perspective inside each channel.
- **One locator for every version.** Earlier codes have the same finder patterns, so their corner markers are ignored. The locator gives the places the chart's four markers would have, so the reading that works from those places is unchanged.
- **No manual marking.** The corner picker on the Read page and the four-marker detector in reading are removed, because nothing would use the points. Alternative: keep the picker as a last resort for old photos, rejected: it keeps the old detector and the picker alive for rare cases. An exact image the app generated is still read as it is now, and the photo test's chart tools keep their own markers.
- **New layout.** Format version 4 is the same chart without the markers, cropped: the strip keeps its place relative to the grid, so the same locator and the same reading serve old and new codes and no second strip offset is needed. The image shows the grid with a margin of 2 squares on three sides, half of the standard's quiet zone and the strip above it, with a little white over the strip. It is no longer square. The version number only tells older programs that the code is newer than they know.
- **Earlier layouts in the encoder.** The encoder writes only the new layout. Earlier layouts remain in the reader and in tests through fixtures.

## Risks / Trade-offs

- [Tilted pictures: three points fit worse than four far apart] → measured in step one on the phone, and the format step waits for it.
- [A margin of 2 squares is narrower than the QR standard's 4, and decoders tolerate it but not always] → tests pass at 2; the phone check decides, and the margin is one constant.
- [Glare or a hand over one finder pattern loses the code, where four markers could lose one and still find it] → accepted; a finder is large and the quiet zone is the same as any QR.
- [The strip in the quiet zone's neighbourhood could disturb the layer pictures] → keep white between them; check with the layer tests on photographed samples.
- [No manual fallback: a photo with a covered finder pattern or heavy distortion cannot be read] → step one measures how often the automatic reading fails; the removal waits for it.
- [The preview and brackets depend on four corners] → derive them from the mapping, and verify them with the smoke checks.

## Measured on the phone

Channel reader, camera 1440p, today's codes (corner markers present, not used when located by finder patterns). Each run about 30 s; how the code was held (straight or tilted) was not recorded, and run 4 was cut short.

| Code | Located by | Frames | Located | Read | First read | Locate / frame |
|---|---|---|---|---|---|---|
| 53 | corner markers | 107 | 107 | 107 | 0.8 s | 73 ms |
| 53 | finder patterns | 112 | 112 | 104 | 0.5 s | 71 ms |
| 85 | corner markers | 107 | 76 | 72 | 1.1 s | 74 ms |
| 85 | finder patterns | 106 | 105 | 88 | 0.8 s | 68 ms |
| 121 | corner markers | 111 | 70 | 58 | 8.0 s | 72 ms |
| 121 | finder patterns | 105 | 100 | 98 | 1.0 s | 74 ms |
| 169 | finder patterns | 102 | 85 | 0 | never | 71 ms |

- Finder patterns locate the code in more frames at 85 and 121 squares (105 and 100 against 76 and 70) and read more of them, at the same cost per frame. The corner markers are lost in many frames, probably because the markers lie at the very edge of the picture.
- At 53 squares finder patterns read 104 of 112 frames against 107 of 107. The failures were quick (4 ms), so the code was located but the first layer did not read.
- 169 squares are located in most frames and still never read, as before: the problem is not the locating.
- Decision: go on with the new layout. Photos of earlier codes are read by the same locator, as these runs were of earlier codes.

## Migration Plan

Codes already made keep working. New codes use the new layout from the format step. If step one disappoints, nothing in the format or the reading has changed and the locator stays only as a test choice.
