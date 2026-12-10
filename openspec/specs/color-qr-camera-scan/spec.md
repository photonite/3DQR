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
