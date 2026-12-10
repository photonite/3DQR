# Tasks

## 1. Analysis library

- [x] 1.1 Implement chart layout, seeded balanced content and chart rendering; verify with tests for determinism, balance and table colors only
- [x] 1.2 Implement the four-point mapping and square sampling; verify with tests that read a synthetically tilted chart correctly
- [x] 1.3 Implement both classifiers and the report, including the wrong-input warning; verify with tests for an exact image (100%), a color cast and a wrong chart size

## 2. UI

- [x] 2.1 Add the `/photo-test` page with size choice and chart display, linked from the home page; verify all three charts display with sharp squares in the browser
- [x] 2.2 Add photo upload, corner clicking, start over, grid overlay and unsupported-file error; verify the photo input scenarios in the browser
- [x] 2.3 Show the report and download it; verify in the browser that the file matches the screen and no request carries the photo or report

## 3. Integration

- [x] 3.1 Add to the README how to take test photos and read the report; verify the steps by following them with a screenshot of a chart in a production build

## 4. More charts

- [x] 4.1 Add sizes 33 and 41 and the 8-color palette, with 3 layers and the new warning threshold; verify with tests that the 16-color 25, 57 and 97 contents are unchanged and every chart is balanced and reads 100% from its own image
- [x] 4.2 Add the palette choice to the page; verify in the browser that each size and palette displays and analyzes

## 5. Reading methods

- [x] 5.1 Add corner refinement, smaller sampled area and perceptual distance; verify with tests for an off-center click and an exact image
- [x] 5.2 Add local grid adjustment; verify with a test that a chart with a bulged middle reads better than with the strip method
- [x] 5.3 Add bleed correction and lighting correction; verify with tests on a blurred chart and a chart darkened toward one side
- [x] 5.4 Add the combined method; verify with tests that every method reads an exact image at 100% and none uses the expected colors

## 6. Report

- [x] 6.1 Show all methods side by side with pixels per square and region accuracy, and add every square's reading to the download; verify in the browser that the file matches the screen and a 97 analysis completes
- [x] 6.2 Update the README for the new charts and report; verify by re-running the earlier browser checks on a production build
