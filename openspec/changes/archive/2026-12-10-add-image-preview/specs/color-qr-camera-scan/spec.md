# Spec Delta

## ADDED Requirements

### Requirement: Choose to detect images
The scanner SHALL offer a "Detect images" checkbox, off until the user turns it on, and remember the choice on that device.

#### Scenario: Off
- **WHEN** the checkbox is off and a code holding an image is read
- **THEN** the scan stops and the result is shown over the page

#### Scenario: Remembered
- **WHEN** the user turns the checkbox on and opens the app again
- **THEN** it is still on

#### Scenario: Not an image
- **WHEN** the checkbox is on and the code read holds no image
- **THEN** the scan stops and the result is shown over the page

### Requirement: Preview an image over the code
With detection on, a code holding an image SHALL have the image drawn over it in the live picture, following the code's position and tilt, with a button below to download it.

#### Scenario: Preview
- **WHEN** a code holding an image is read
- **THEN** the image covers the code in the live picture, keeping its proportions, and its name, size and download button are shown below

#### Scenario: Code moves
- **WHEN** the code moves or turns in the picture
- **THEN** the image moves with it

#### Scenario: Code leaves
- **WHEN** the code is no longer in the picture
- **THEN** the image is removed from the picture and the download button remains

#### Scenario: Another code
- **WHEN** a different code takes its place
- **THEN** the earlier image is replaced once the new code is read, or the new code's result is shown if it holds no image

#### Scenario: Download
- **WHEN** the user downloads the previewed image
- **THEN** the file is saved and the scanner stays open

## MODIFIED Requirements

### Requirement: Scan a code with the camera
The UI SHALL offer to scan with the camera, preferring a rear camera, show the live picture, and show the data once a code in the picture has been read.

#### Scenario: Code in view
- **WHEN** the user starts a scan and holds a code with up to 57 modules per side steadily in view
- **THEN** the original content is shown, and the scan stops unless the content is previewed over the code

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
The system MUST release the camera when a code has been read and no preview is shown over it, when the user stops the scan and when the user leaves the page.

#### Scenario: Stop
- **WHEN** the user stops a scan
- **THEN** the live picture disappears and the camera is no longer in use

#### Scenario: Closing a preview
- **WHEN** the user closes the scanner while an image is previewed
- **THEN** the camera is no longer in use
