## 1. Measure locating by finder patterns

- [x] 1.1 Add a locator by finder patterns in `lib/` that gives the chart's four corners from a gray picture of today's layout, with unit tests on generated images without corner markers at several sizes, a tilt and a curve. Verify with `npm test`.
- [x] 1.2 Let the channel reader take corners from that locator, and add the "located by" choice to the scan test with its report. Verify with `npx tsc --noEmit` and the browser smoke run.
- [x] 1.3 On the phone, run each locator on the 53, 85 and 121 square test codes, held straight and tilted, and write the numbers into design.md. Decide whether to go on, and whether old photos read well enough to remove marker reading.

## 2. New layout

- [x] 2.1 Write the new layout (version 4, no corner markers, quiet zone only, strip above the grid) in the layout and encoding code, with the share of the image tested. Verify with `npm test`.
- [x] 2.2 Read every version by the one locator, with fixtures of versions 2 and 3 still read from images and photos. Verify with `npm test`.
- [x] 2.3 Show the live brackets and the preview image over a code of any version, from corners derived from the locator. Verify with the browser smoke run.

## 3. Remove marker reading

- [x] 3.1 Remove the corner picker from the Read page and read uploaded photos automatically, showing an error and the photo when reading fails. Verify with the browser smoke run.
- [x] 3.2 Remove the four-marker detector and the code and tests that only it used, keeping the photo test's chart tools; the scan test then has only the finder locator. Verify with `npx tsc --noEmit` and `npm test`.

## 4. Documentation and phone check

- [x] 4.1 Update the README and the test codes in the scan test. Verify by reading them.
- [x] 4.2 On the phone, check that 53, 85 and 121 squares read, that an earlier code still does, and that an uploaded photo of an earlier code reads without marking.
