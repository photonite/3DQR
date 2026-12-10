# Tasks

## 1. Shared reading code

- [x] 1.1 Move geometry, sampling, refinement, grid adjustment and color distance to `lib/vision`; verify the existing photo test tests pass

## 2. Format version 2

- [x] 2.1 Implement 3-layer framing and capacities; verify with tests for padding and each limit
- [x] 2.2 Render version 2 images with strip and markers; verify with tests for colors, black and white finder patterns and layout at several sizes
- [x] 2.3 Read exact version 2 images and keep version 1 reading; verify round-trip tests at all levels including maximum size, and a stored version 1 image

## 3. Photo reading

- [x] 3.1 Find the number of modules; verify with tests for every size from 21 to 97 on tilted synthetic photos
- [x] 3.2 Read a photo from marked corners; verify the photo reading scenarios with synthetic tilted, curved, color-shifted, off-center and blurred photos

## 4. Web UI

- [x] 4.1 Extract the corner marking component; verify the photo test page behaves as before in the browser
- [x] 4.2 Make the read screen accept JPEG, ask for markers when needed and allow marking again; verify the UI scenarios in the browser
- [x] 4.3 Update the generate screen's capacities and the README; verify generate, download and read in a production build

## 5. Real photos

- [x] 5.1 Read the user's photos of generated codes on their screen at about 25, 41 and 57 modules; record the results in design.md

## Workflow follow-up

- When syncing specs, update the Purpose of `color-qr-codec`, which still says 16 colors; a delta cannot change it.
