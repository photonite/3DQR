# Design

## Context

The scanner reads one frame at a time in a worker and stops at the first read. Each frame yields the four marker centers; `homography` maps between them and the code's layout. Marker detection took 14 ms on a 1920×1080 frame and 61 ms at 4K on the development Mac. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- An image that stays on the code well enough to look attached to it.

**Non-Goals:**
- Following the screen's curve: a flat four-point mapping is enough.
- Tracking more than one code at a time.

## Decisions

### Recognizing images
A small reader of file headers gives the type and dimensions of PNG, JPEG, WebP and GIF from the bytes, before the browser decodes anything: a few kilobytes can state dimensions that would fill the memory. The preview is an `img` from a blob typed with that image type, which runs nothing.

### Tracking and re-reading
After a read, a second worker only finds markers, on frames reduced to at most 1920 pixels, while the first goes on reading about every two seconds. Detection alone cannot tell codes apart, for instance when the other screen swaps one code for the next without moving, so re-reading is what notices it. One worker for both would freeze the image during each read. Missed markers are tolerated for about 300 ms before the image is removed.

### Drawing
The image is placed in an element covering the code's grid square, on white, and warped onto the screen with a CSS `matrix3d` built from the same four-point mapping, composed with the scaling that crops the video. The coefficients are exposed from `homography` instead of being solved a second time.

### Controls
The checkbox and the download button sit in the scanner's bottom bar: below the picture, within reach, and still there when the code drifts out of view. The choice is kept in `localStorage`.

## Risks / Trade-offs

- [The image lags or jitters on a slower phone] → reduced frames for tracking. On an Android phone the lag was acceptable with small images, so positions are not smoothed.
- [A download ends full screen on Android, which closes the scanner] → the scanner stays open if full screen ends within two seconds of pressing Download. On an Android phone, downloading left the scanner open.
- [The camera stays on longer] → only while a preview is wanted; hiding the tab or closing still releases it.
- [Pictures that fit a code are tiny] → accepted for now; shrinking on the Create page was left out.
