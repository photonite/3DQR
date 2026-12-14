# Design

## Context

A frame of the animation is a code of the present format (version 4, 8 colors, 3 layers), so the colors, the strip, the locator and the channel reader stay as they are. At 85 squares per side and level M a frame holds about 1.5 kB, and the phone tests read 85 squares reliably but not every frame: the scan reads some of the frames the camera sees, and a frame changing while the camera exposes it may be spoiled. The scanner today keeps layers from earlier frames and completes a code from them (spec: build a code from several frames), which would join layers of different frames in an animation. Content is limited to 10,000 bytes (`MAX_CONTENT_SIZE`).

## Goals / Non-Goals

**Goals:**
- Larger content through frames that survive misses and wrong reads, without the scanner needing to know the order.
- A download that plays everywhere and keeps the colors exact.
- No change to the colors, the layers, the layout or the locator.

**Non-Goals:**
- Video files (their compression smears the colors, and the 8 colors must stay apart).
- Reading an animation from an uploaded file.
- Speeding the camera up; the frame rate is set by what the reader manages.

## Decisions

- **A fountain code, not numbered frames.** The stored bytes of the content (already compressed and encrypted) are cut into blocks of equal size. Every frame carries the exclusive or of a random half of the blocks, chosen by a seed that is also in the frame. The reader keeps the independent frames it has (Gaussian elimination over bits, which is cheap for at most about 70 blocks) and has the whole once it holds as many as there are blocks, which takes the blocks plus one or two more frames, in whatever order. With numbered frames a missed frame costs a whole round to come back, which at about half the frames read means many rounds; the fountain avoids that. Alternative: sparse frames peeled one by one (an LT code), which needs 1.1 to 1.5 times the blocks for series this small; rejected.
- **A frame is a flagged code.** The stored bytes of a frame are a part header and one block, framed as any content with a new flag (`FLAG_PART`), version 4. The part header: the series id (random, 4 bytes), the stored length of the whole, the block size, the original flags of the content, the seed of the frame, and a CRC-32 of the whole stored content. The code's own check (the CRC of the stored bytes in the header and the QR error correction) already rejects a wrongly read frame. An older reader that sees the flag treats the code as content it cannot unpack, and does not return garbage. Alternative: a new format version; rejected because the layout is the same.
- **Frame size and speed.** The animation uses 85 squares per side and level M, and 5 frames per second, since that is where the phone tests read reliably and about what the reader manages in a second. The number of frames in a round is twice the number of blocks plus 6, so that rounds repeat as few frames as possible. The limit of 100,000 bytes comes to about 68 blocks, 142 frames and 28 s a round.
- **GIF written by the page.** A GIF writer of our own (LZW over an 8 color palette, one frame per code, the loop extension, a delay of 20 hundredths of a second) writes the file, so there is no dependency and the colors are exact (GIF holds a palette). The page shows the same file with an `img`, which every browser animates, so what is shown and what is downloaded cannot differ. Alternative: a canvas drawn by the page, which could pause and show a counter, but would not be the file. Alternative: animated PNG or WebP, which fewer galleries play.
- **Scanner collects in the reader worker.** The worker keeps a collector for the series it is reading and the page asks it for progress. A series is recognised when layer 0 of a frame reads with the new flag. From then on, layers are not kept between frames (the worker's layer memory is turned off until 10 frames in a row show no code), a frame counts only if all three layers read in it, and a frame with another series id drops the collector and starts again. The scanning logic lives in `lib/color-qr/scan.ts`, so that it can be tested apart from the worker. The scan stops when the collector has the whole stored content with a matching CRC, and hands it to the same step that opens a single code, so protected content asks for the password then.
- **Progress.** The figure is the share of blocks that the peeling has solved so far; it goes forward only. It is shown in the same place as the "reading" message.

## Risks / Trade-offs

- [A frame changes while the camera exposes it] → the frame is dropped by its checks; the fountain makes up for it, and the frame rate can be lowered.
- [The GIF of the largest series is about 8 MB or more, since the frames are noise that LZW cannot shrink] → a smaller picture per frame is a choice for after the phone check.
- [A series of 100,000 bytes takes long to scan if the phone reads few frames] → the limit is a number to change after the phone check, and the page says the time of a round.
- [Layers of different frames mixed] → turned off once a series is recognised; the first frame read of a series, before layer 0 is read, could pair a layer from the last frame, and the integrity check drops it.
- [Peeling needs more frames than blocks for small series] → the tests measure the overhead for 1, 5, 20 and 70 blocks, and the number of frames per round is set from it.
- [Older readers] → they do not read the part, and say that the code cannot be read, as they do for any flag they do not know.

## Open Questions

- Whether 85 squares or a smaller frame gives the shortest scan, which the phone check will tell; the size is a constant.
