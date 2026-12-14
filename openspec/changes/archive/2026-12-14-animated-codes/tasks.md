## 1. The series

- [x] 1.1 Add the series module: cutting stored bytes into blocks, making a frame's block from a seed (robust soliton degrees), the part header, and a collector that peels frames, reports progress, returns the whole only when its CRC matches, drops a frame of another series, and ignores repeats. Unit tests: rebuilds from any order, with a third of the frames missing, with repeated frames, and with a corrupt frame; overhead measured for 1, 5, 20 and 70 blocks (assert it stays under 1.5 times for 20 or more blocks). Verify with `npm test`.
- [x] 1.2 Add `FLAG_PART` to the frame format and a way to render a part as a code and to read it back as a part, not as content. Unit tests: a part survives `renderFrame` and a photographed, tilted copy read by `decode`, and a single code still reads as content. Verify with `npm test`.
- [x] 1.3 Raise the content limit to 100,000 bytes for animations only, with the message that states it. Unit tests for both limits. Verify with `npm test`.

## 2. The GIF

- [x] 2.1 Write the GIF writer: an 8 color palette, LZW, one frame per image, the loop extension and a delay. Unit test with a small decoder in the test that reads the file back to the exact pixels of every frame, and that the file has the loop extension and the delay. Verify with `npm test`.

## 3. The creating page

- [x] 3.1 Add the animation choice to the creating page: frames made from the content (and the password), the animation shown with an `img` of the GIF, the number of frames and the time of a round, the hint when content is too large for one code, full screen, and download. Verify with `npx tsc --noEmit` and a browser check that content over one code's size gives a GIF with several frames that downloads and that full screen shows it.

## 4. The scan

- [x] 4.1 Make the reader worker recognise a part, collect parts, turn off the layer memory for a series, and return progress and the whole content. Unit test by feeding photographed frames of a series, shuffled and with some left out, and one from another series. Verify with `npm test`.
- [x] 4.2 Show progress on the scan page, stop the camera when the content is whole, and open it as a single code is opened (file, text, password). Verify with `npx tsc --noEmit` and a browser check with a fake camera that plays frames of a series and ends in the content.

## 5. Documentation and phone check

- [x] 5.1 Describe the animation in the README: what it is, the limit, the GIF, and how to scan it.
- [x] 5.2 On the phone, make an animation of about 10 kB, 50 kB and 100 kB from the desktop, scan each, and note the time it takes, the frames read and the failures.
