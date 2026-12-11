# Tasks

## 1. Measure on the phone

- [x] 1.1 Add the channel reader beside the present one (color correction, layers, stopping at the first failure); verify with unit tests that synthetic photos with mixed channels, including a 121-square code, give the content back, and that a damaged one gives none
- [x] 1.2 Add the scan test page with the choice of reader and picture size, per-step times and the copyable report, linked from the color photo test page; verify with a fake camera that runs are listed and compared, that the report holds no content and that nothing is sent
- [x] 1.3 The user scans codes of 53, 85, 121 and 169 squares with both readers at each size and hands over the report; record it in design.md and apply the gate
- [x] 1.4 Add the choice of the picture size asked of the camera; the user runs the channel reader on a 121-square code at each size; record what taking a frame costs and what is still read

## 2. Scanner

- [x] 2.1 If the gate passed: read frames with the channel reader at the chosen size, keep layers between frames, and run the present reader as fallback. If not: make the present reader give up sooner. Verify with unit tests for parts read in different frames and for a code swapped halfway, and with a fake camera that scanning, preview over the code, re-reading and encrypted codes work as before
- [x] 2.2 Verify that a blurred 121-square code leaves the scanner taking several frames a second and that stopping is immediate

## 3. Finish

- [x] 3.1 Update the README where it describes scanning and the test pages; verify it matches
- [x] 3.2 The user scans the same codes with the finished scanner; record the times beside the earlier ones in design.md
