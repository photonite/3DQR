# Design

## Context

The reader works on still pixels and runs on the main thread. A failed read can take about 6 s, because every candidate code size is tried twice. Browsers open a camera only on `localhost` or over HTTPS, and the target is Brave (Chromium) on an Android phone on the same network as the development machine. See proposal.md for motivation.

A probe shrank four real photos so the code was 440 to 1260 pixels wide; all twelve versions were detected (10 to 50 ms) and read (50 to 770 ms). Real video adds motion blur, focus changes, compression and coarser color, which the probe did not include.

## Goals / Non-Goals

**Goals:**
- Read codes up to 57 modules from a phone's live picture within a few seconds in good conditions.
- Find out early whether the camera opens at all over a self-signed certificate.

**Non-Goals:**
- Combining information from several frames.
- Serving the app to anyone outside the local network, or HTTPS for the production server.

## Decisions

### Own certificate, not Next's automatic one
`next dev --experimental-https` alone downloads mkcert and installs a root certificate on the machine. The phone would not trust that root either, so it buys nothing. A script `npm run dev:phone` instead finds the machine's network address, creates a self-signed certificate for it with `openssl` (renewed if the address changes) in `certificates/`, and starts `next dev` with `--experimental-https-key`, `--experimental-https-cert` and `-H <address>`. The phone shows a warning once, which the user accepts. Check in the installed Next that giving key and certificate does not run mkcert.

### One worker for all reading
A web worker owns detection and reading, for uploads and camera frames. A result carries the request it answers. A running job that is no longer wanted is abandoned by ending the worker, so a new file does not wait behind an old failing read. Pixels of an upload are copied, because the page needs them again for manual marking; camera frames can be transferred. Alternative: yield between steps on the main thread; rejected because single steps are still long.

### One frame at a time
The scan grabs the newest video frame, sends it, and grabs the next only after the answer. No queue, so slow frames never pile up. The camera is asked for its highest resolution up to 3840 by 2160, with the rear camera preferred; detection already works on a reduced copy.

### Limited effort per frame
For a camera frame the reader tries only the most likely few code sizes, so that a bad frame fails quickly and the next one gets its chance. Uploads keep the full search. The limit is set by measuring failure times and success on video-sized images.

Measured: in all 28 readable cases (video-sized real photos and synthetic flat, curved and blurred pictures) the first code size was right, and an unreadable 97-module frame took 1.0, 2.0, 3.3 and 6.8 s with 1, 2, 3 and all sizes. A frame gets 2 sizes; every fifth frame with markers gets all of them, so that a consistently wrong size estimate cannot block a scan.

### Testing without a phone
Headless Chrome can play a video file as its camera, so browser checks feed it synthetic and shrunken real pictures.

## Risks / Trade-offs

- [Brave may not open the camera behind a certificate warning] → first task, before anything is built on it. If it fails, ask the user to choose between installing a certificate authority on the phone and hosting a copy.
- [Video frames too poor for 57 modules] → the user tries several sizes; record the largest that reads.
- [The development server is visible to others on the network while running] → only started on request; say so in the README.
- [The development build reads more slowly than a production build] → measure on the phone before optimizing.
- [Brave's fingerprint protection alters canvas pixels slightly] → colors are matched by nearness and taken from many pixels; confirmed by the phone test.

## Results (2026-12-10)

- Brave on the user's Android phone showed the camera picture over the self-signed certificate, after the camera permission was enabled on the phone (it did not ask by itself).
- Headless Chrome with real photos shrunk to video size and 4:2:0 color as its camera: 30, 300, 630 and 634 bytes were read from the first frame, 0.1 to 0.3 s. A 630-byte code was still read in a frame only 420 pixels wide. These are still pictures, without motion blur or focus changes.

### On the phone

The user reported that it works perfectly. From the development server's log, the rear camera delivered 2160 by 3840 pixels.

| Data | Modules | Frames | Time to read |
| --- | --- | --- | --- |
| 14 bytes | 21 | 17 | 7.0 s |
| 89 bytes | 29 | 3, 1, 1 | 1.7, 0.5, 0.5 s |
| 530 bytes | 53 | 8 | 3.0 s |
| 1594 bytes | 89 | 3, 3 | 6.7, 2.9 s |

Module counts follow from the data size at level M. Only successful scans are logged with their size, so this does not show how often a scan gives up or is abandoned. Times include aiming the phone: in the slow 21 and 53 module runs only one frame had markers in view. One phone, one screen. 1594 bytes is the largest amount read so far; a black and white code of that size holds 560 bytes.
