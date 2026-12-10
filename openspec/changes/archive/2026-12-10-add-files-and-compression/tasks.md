# Tasks

## 1. Codec

- [x] 1.1 Add packing and unpacking of content (compression, file names, size limit); verify with unit tests for the compression, file and size scenarios
- [x] 1.2 Write format version 3 and keep reading versions 2 and 1; verify the round trip, capacity, rejection and photo tests, including images of version 2 made before the change and kept as fixtures

## 2. App

- [x] 2.1 Show received content: text, or a file with name, size, preview and download, on upload, photo and scan; verify in the browser, including an HTML file and a camera scan of a file
- [x] 2.2 Offer text or a file on the Create page with original and stored sizes; verify generating from both, the too-large errors and a round trip of a file through download and upload
- [x] 2.3 Add the warning for large codes; verify at 89 and 93 squares per side

## 3. Finish

- [x] 3.1 Update the README for files, compression and format version 3; verify it matches the app
- [x] 3.2 Check that nothing is sent over the network and the browser checks still pass; verify on the production build
- [x] 3.3 The user creates and scans a compressed text and a small file with the phone; record the result in design.md
