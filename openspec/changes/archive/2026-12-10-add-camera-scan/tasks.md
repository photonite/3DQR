# Tasks

## 1. Camera on the phone

- [x] 1.1 Add `npm run dev:phone` with a self-signed certificate and ignore `certificates/` in git; verify that the app is served over HTTPS at the network address and that mkcert is not downloaded or run
- [x] 1.2 Add a camera preview with stop and clear messages for refused, missing and insecure cases; verify in headless Chrome with a fake camera
- [x] 1.3 The user opens the app on the phone and starts the preview; record in design.md whether it works and the picture size the camera delivers

## 2. Background reading

- [x] 2.1 Move detection and reading into a worker and use it for uploads; verify the existing browser checks, that the page responds during a failing read and that an outdated result is dropped

## 3. Scanning

- [x] 3.1 Add a limited-effort reading mode for camera frames; verify with tests and record success and failure times on video-sized pictures
- [x] 3.2 Scan the preview frame by frame, draw found markers, show the result and release the camera; verify the scan scenarios and that nothing is sent, in headless Chrome with a fake camera
- [x] 3.3 Describe phone scanning and its limits in the README; verify the steps match the app

## 4. Real use

- [x] 4.1 The user scans codes of about 25, 41 and 57 modules with the phone; record which read and how long it took in design.md
