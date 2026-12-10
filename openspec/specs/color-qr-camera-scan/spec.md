# color-qr-camera-scan Specification

## Purpose

Reads an 8-color QR code from a live camera picture, so that a code can be read by pointing a phone or camera at it, without taking and uploading a photo.

## Requirements

### Requirement: Scan a code with the camera
The UI SHALL offer to scan with the camera, preferring a rear camera, show the live picture, and show the data once a code in the picture has been read.

#### Scenario: Code in view
- **WHEN** the user starts a scan and holds a code with up to 57 modules per side steadily in view
- **THEN** the original content is shown and the scan stops

#### Scenario: Markers found
- **WHEN** the markers of a code are found in the picture
- **THEN** their positions are shown on the live picture

#### Scenario: No code in view
- **WHEN** the picture shows no readable code
- **THEN** scanning continues and no data is shown

#### Scenario: Scan again
- **WHEN** the user chooses to scan again after a read
- **THEN** the previous result is removed and scanning restarts

### Requirement: Camera use ends with the scan
The system MUST release the camera when a code has been read, when the user stops the scan and when the user leaves the page.

#### Scenario: Stop
- **WHEN** the user stops a scan
- **THEN** the live picture disappears and the camera is no longer in use

### Requirement: Explain an unusable camera
The UI SHALL say why scanning cannot start, and uploading a photo SHALL remain possible.

#### Scenario: Permission refused
- **WHEN** the user refuses access to the camera
- **THEN** a message says that access was refused

#### Scenario: Insecure address
- **WHEN** the page is opened over plain HTTP from another device
- **THEN** a message says that the camera needs HTTPS

### Requirement: Full-screen scanning on phones
On a phone-sized screen the live picture SHALL fill the device's whole screen while scanning, without the browser's bars, where the browser allows it, and the browser window otherwise. There SHALL be a way to close it, and found markers SHALL be drawn where they appear in the picture.

#### Scenario: Scanning on a phone
- **WHEN** the user starts a scan on a phone
- **THEN** the camera picture fills the device's screen, with the address bar and system bars hidden, and a close button is visible

#### Scenario: Browser without full screen
- **WHEN** the browser cannot or will not go full screen
- **THEN** the camera picture fills the browser window and scanning works the same

#### Scenario: Closing
- **WHEN** the user closes the scanner, by its button or the device's back action
- **THEN** the home page is shown again with the browser's bars, and the camera is released

### Requirement: Act on a scanned result
After a successful scan the UI SHALL show the result over the page and let the user copy text or download a file, scan again or close it.

#### Scenario: Copy
- **WHEN** the user copies a scanned text
- **THEN** the text is on the clipboard and the UI confirms it

#### Scenario: Scanned file
- **WHEN** the scanned code carries a file
- **THEN** its name and size are shown and it can be downloaded

#### Scenario: Close
- **WHEN** the user closes the result
- **THEN** the home page is shown without the result
