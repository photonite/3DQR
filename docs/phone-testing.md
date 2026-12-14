# Phone testing

- [Scanning with a phone](#scanning-with-a-phone)
- [The scan test](#the-scan-test)
- [Color photo test](#color-photo-test)

## Scanning with a phone

Browsers open a camera only on `localhost` or over HTTPS. To scan with a phone on the same Wi-Fi:

1. Stop `npm run dev` if it is running, then run `npm run dev:phone`.
2. On the phone, open the `https://` address it prints. The certificate is self-signed, so the browser warns once: choose **Advanced**, then proceed.
3. Tap **Scan with camera** and allow access. If the browser never asks, check that the browser app has the camera permission in the phone's settings.
4. Point the camera at a code on another screen, with the whole code and the strip above it in the picture, and hold steady.
5. The result appears over the page, to copy or to scan again.

On a phone the camera picture fills the screen, with the browser's bars hidden where the browser can do that (iPhone Safari cannot). Its edges are cut off to fit, but the whole frame is read. Close it with the button at the top or the phone's back action.

While `dev:phone` runs, anyone on the network can open the app. The certificate is kept in `certificates/`, which git ignores. If the machine has several network addresses, set `PHONE_HOST` to the one to use.

How the scanner works: the camera is asked for 1440p. Each frame is cut into its three color channels, each read as a black-and-white QR code by the decoder after the colors are corrected against the code's color strip. Layers read in one frame are kept for the next, so a code can be put together from several frames, except while an animation plays, when each frame is read whole. A frame that cannot be read is left behind within about 0.1 s, and every eighth frame with a located code is also tried by the older reader, which reads each square on its own.

### What has been measured

On one Android phone (Brave, development build), a code of 121 squares (about 3,000 bytes at error correction M) was read in about 1.7 seconds, with about two frames a second read. Codes of 169 squares were not read at all. The size and the camera's resolution are the main limits: no color palette tried beat the 8 colors in the phone tests, and the animation's codes are kept at 85 squares for that reason. Animations scan best at a slow speed, as a fast one blends frames.

## The scan test

`/scan-test` (linked from the color photo test) shows a test code of 53, 85, 121 or 169 squares and times reading it with the camera of another device. The reader, the picture size asked of the camera and the reduction can be chosen, and the report can be copied. It reports where the time goes: the picture size, and the typical time to grab a frame, to find the code and to read, for frames that succeeded and ones that did not.

On the development server only, every finished run is also stored by itself, as one line of JSON in `logs/test-runs.jsonl` (ignored by git): the settings, the summary, and the timings and flags of every frame, with no code content and no pictures. A production build has no such route and sends nothing. Delete the file whenever you like.

## Color photo test

Measures which of 16 or 8 colors can still be told apart in a photo of a screen. Open `/photo-test` (linked at the bottom of every page).

1. Choose the number of squares per side and the number of colors. Set the screen brightness you want to test and avoid reflections.
2. Photograph the chart so that all four black corner markers are in the picture and it fills as much of the frame as possible.
3. Save the photo as JPEG or PNG, without shrinking it. iPhones save HEIC by default: set Settings > Camera > Formats to "Most Compatible".
4. Keep the same chart selected, upload the photo, and click each marker: top left, top right, bottom right, bottom left. The color strip is at the top.
5. Check that the drawn grid lines up with the squares. If not, use **Start over**.
6. Read the report and download it to compare photos. Dense charts take a few seconds.

The report compares reading methods side by side:

| Method | What it does |
|---|---|
| Fixed table | Matches each square against the official colors |
| Strip | Matches against the colors as your camera saw them. All methods below build on this one |
| Corner refinement | Moves your clicks to the centers of the markers |
| Grid adjustment | Finds where squares really are, area by area |
| Smaller area | Samples only the middle of each square |
| Bleed correction | Removes color mixed in from neighboring squares |
| Perceptual distance | Compares colors in CIE Lab instead of RGB |
| Lighting correction | Evens out brightness using the white around the grid |
| All combined | Everything above together |

No method uses the chart's expected colors. "Damaged codewords" estimates how much damage the worst of the stacked QR codes would take, to compare with what error correction can recover. A black and white code of 57 squares holds 271 bytes; to beat that, 16 colors must work at 33 squares or more, and 8 colors at 41 or more.
