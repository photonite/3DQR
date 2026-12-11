# Design

## Context

See proposal.md. A scan frame goes: find the markers (about 0.1 s on a 2160-wide picture), then guess the code's size and sample every square, then try again correcting for a curved screen. That last step is most of a failed frame. The decoder in the app (zxing-cpp) already finds a QR code's size and all its alignment patterns by itself.

In the palette each of yellow, cyan and magenta carries one layer, and each darkens one channel: blue holds layer 0, red layer 1, green layer 2. So a channel of the picture is an ordinary black-and-white QR code.

Measured on still pictures on a development computer:

| | Result |
| --- | --- |
| Four real photos, raw channels | 2 of 3 layers read, red never |
| The same, corrected against the color strip | 3 of 3, 45 to 80 ms a layer |
| Synthetic 85 to 169 squares, 1080 to 2160 wide | all read; 195 ms a frame at 2160, 87 at 1440, 50 at 1080 |
| Present reader on the synthetic ones | 94 to 250 ms |

Not known: any of this on the phone, on live video, or with large real codes.

## Goals / Non-Goals

**Goals:**
- Many more frames tried per second, above all when a frame cannot be read.
- Numbers from the phone before the scanner changes.

**Non-Goals:**
- A new code format, or a series of codes.
- Faster reading of uploaded images.
- Rewriting the reader in WebAssembly or for the graphics chip.

## Decisions

### Measure first, with a gate
The scanner takes the channel reader only if, on the phone, it reads the codes the present reader reads (53, 85 and 121 squares at least), and its typical failed frame is at least three times quicker. If not, the scanner only gives up sooner: the curve correction runs on some frames instead of all, and all sizes are never tried on a frame.

### Correct the colors, then split
The eight swatches of the strip are sampled where the markers put them, and a 3 by 4 linear fit from seen to printed color is applied to the channel being read. A fixed correction was rejected: screens and light differ.

Only the part of the picture that holds the code is corrected and decoded.

### Test codes come from the page
Typed text compresses, so it does not give a predictable size: the test page makes codes of random content.

### The marker finder stays
It places the strip, and takes the least of the time. Placing the strip from where the decoder reports the code is a later possibility.

### Stop at the first layer that fails
Layers are read one after another; one failure ends the frame. Layers already read are kept and the next frame starts with a missing one.

### Keeping layers
The newest of each layer is held while the markers stay in view; ten frames in a row without them clear it. When all are held they are checked by the header's checksum; a mismatch means parts of different codes, so the older ones are dropped.

### The present reader as fallback
It runs on every eighth frame with markers that the channels did not read, trying two code sizes, and so also reads version 1 codes, whose four layers the channels do not hold.

### Smaller picture
The camera is asked for 1440p, not its best: taking a frame costs 120 ms there against 270 ms at 2160p, and reducing a frame afterwards does not make that cheaper.

### Readers in parallel and reusing the last frame: not yet
One reader per layer, and keeping markers and correction between frames, save tens of milliseconds and add state. Reconsider only if the phone still feels slow.

### Not the phone's own barcode detector
It returns text only, and layers are bytes.

## Risks / Trade-offs

- [Live video is softer than still photos] → the gate; the present reader stays.
- [Color bleed defeats the linear correction at large sizes] → the test page shows which layer fails.
- [A smaller picture loses large codes] → the test page compares sizes; use the largest that is needed.
- [A curved or glaring screen] → the decoder follows its alignment patterns; the present reader runs as fallback.

## Results on the phone

The user's phone (Android, Brave), live camera giving 2160 by 3840, codes on a computer screen, development build. 24 runs. Read is frames read of frames with markers; times are medians of reading only.

| Squares | Picture | Current: read, success / failure | Channels: read, success / failure |
| --- | --- | --- | --- |
| 53 | 2160 | 43/44, 116 / 425 ms | 48/48, 131 ms / - |
| 53 | 1440 | 17/17, 116 ms / - | 36/36, 50 ms / - |
| 53 | 1080 | 50/50, 110 ms / - | 51/51, 36 ms / - |
| 85 | 2160 | 12/13, 585 / 1476 ms | 15/18, 169 / 134 ms |
| 85 | 1440 | 12/13, 603 / 913 ms | 31/31, 89 ms / - |
| 85 | 1080 | 10/13, 548 / 1282 ms | 25/25, 55 ms / - |
| 121 | 2160 | 1/5, 1117 / 3336 ms | 12/13, 180 / 473 ms |
| 121 | 1440 | 3/7, 1149 / 1903 ms | 16/16, 84 ms / - |
| 121 | 1080 | 4/6, 1175 / 2064 ms | 17/18, 63 / 361 ms |
| 169 | 2160 | 0/4, - / 3267 ms | 0/23, - / 98 ms |
| 169 | 1440 | 0/4, - / 3599 ms | 0/35, - / 48 ms |
| 169 | 1080 | 0/3, - / 3823 ms | 0/18, - / 38 ms |

The runs on 169 squares are the last six, which the report labels 121: taken to be the page's choice left unchanged.

- **The gate is passed.** Channels read everything the current reader read, up to 121 squares, with failed frames at least 5 times quicker.
- **Picture: 1440.** It read every frame with markers at 53, 85 and 121.
- **169 squares reads with neither**, at any width: not one layer.
- **Taking a frame from the camera is now the largest cost:** 220 to 320 ms whatever it is reduced to, more than finding the markers (about 75 ms) and reading (84 ms at 121 squares) together. Reducing the picture on the page does not help; a smaller picture from the camera, or another way of getting its pixels, might.

### Camera size (same phone, channels, 121 squares)

| Asked of the camera | Picture | Grab a frame | Read, of frames with markers | Reads a second | Reading, success / failure |
| --- | --- | --- | --- | --- | --- |
| 2160p | 2160 x 3840 | 272 ms | 22 of 30 | 1.1 | 198 / 111 ms |
| 1440p | 1440 x 2560 | 121 ms | 43 of 72 | 2.1 | 83 / 27 ms |
| 1080p | 1080 x 1920 | 75 ms | 67 of 145 | 2.6 | 55 / 22 ms |

Failures at 1080p were all or nothing: no frame gave some layers only. Whole frames being too blurred or too small fits that, so stopping at the first failed layer stays.

**Decision: ask the camera for 1440p** and read its picture as it comes. 1080p gives a few more reads a second but loses more frames on a 121-square code, and none larger would be read. A frame takes about 0.27 s, against about 1.5 s for the current reader in the first runs.

## Finished scanner on the phone

The user scanned codes of 53, 85 and 121 squares from `/scan-test` with the normal Read page, and said all worked wonderfully. 169 squares gave no reads. No times were recorded: the scanner's "Scan read a code" lines (`console.info`) do not reach the development terminal, as Next 16.2 forwards only warnings and errors by default (`logging.browserToTerminal`).

Left for later: why 169 squares reads with neither reader. Resolution is not the cause (2160p did no better), so look at the code's size on the screen shown, focus and moire, and which layer fails.
