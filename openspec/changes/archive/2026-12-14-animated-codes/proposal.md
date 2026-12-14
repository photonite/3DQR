# Proposal

## Why

One code holds at most about 7 kB, and the phone tests show that 85 squares per side (about 1.5 kB) is where reading is reliable. More data needs more codes, and an animation of codes on one screen, filmed by one scan, is the way to carry it without taking a picture of each.

## What Changes

- Content too large for one code can be made into an animation: a series of codes of the present format, shown one after another and repeating.
- The series is built so that any large enough set of its frames rebuilds the content, in any order, however many frames the camera misses. A frame that is read wrong is dropped by its own check.
- The animation can be downloaded as a GIF, which plays in browsers and photo galleries, keeps the 8 colors exactly, and loops.
- The camera scan collects the frames it reads, shows how far it is, stops by itself when the content is whole and checked, and then shows it as it shows any code, including the password question.
- While an animation is being scanned, the scan reads whole frames only, so that layers of two different frames are never put together.
- The size limit for content rises from 10,000 bytes to 100,000 bytes when it is made into an animation.
- **Out of scope:** video files, reading an animation from an uploaded file (it is scanned from the screen), changing the layer count or the colors of a frame, and an animated code for the color photo test or the scan test.

## Capabilities

### New Capabilities
- `color-qr-animation`: content carried by a series of codes shown as an animation, its download as a GIF, and its scanning with the camera.

### Modified Capabilities

None. The existing requirements about a single code stay as they are; the animation is a separate choice on the creating page.

## Impact

- New code: the series (splitting, repair frames, collecting), a GIF writer, and their tests, in `lib/color-qr`.
- The frame format gains a flag for a part of a series; the version stays 4, and older readers see an unknown flag, not a broken code.
- `app/Generate.tsx`: the animation choice, preview, full screen and download. `app/Scan.tsx` and the reader worker: collecting frames and showing progress.
- No new dependency. README gains a short section.
