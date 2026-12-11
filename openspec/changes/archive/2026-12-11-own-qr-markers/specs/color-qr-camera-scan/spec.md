## MODIFIED Requirements

### Requirement: Scan a code with the camera
The UI SHALL offer to scan with the camera, preferring a rear camera, show the live picture, and show the data once a code in the picture has been read.

#### Scenario: Code in view
- **WHEN** the user starts a scan and holds a code with up to 57 modules per side steadily in view
- **THEN** the original content is shown, and the scan stops unless the content is previewed over the code

#### Scenario: Markers found
- **WHEN** a code is found in the picture
- **THEN** the corners of its squares are marked on the live picture

#### Scenario: No code in view
- **WHEN** the picture shows no readable code
- **THEN** scanning continues and no data is shown

#### Scenario: Scan again
- **WHEN** the user chooses to scan again after a read
- **THEN** the previous result is removed and scanning restarts

### Requirement: Full-screen scanning on phones
On a phone-sized screen the live picture SHALL fill the device's whole screen while scanning, without the browser's bars, where the browser allows it, and the browser window otherwise. There SHALL be a way to close it, and the corners of a found code SHALL be drawn where they appear in the picture.

#### Scenario: Scanning on a phone
- **WHEN** the user starts a scan on a phone
- **THEN** the camera picture fills the device's screen, with the address bar and system bars hidden, and a close button is visible

#### Scenario: Browser without full screen
- **WHEN** the browser cannot or will not go full screen
- **THEN** the camera picture fills the browser window and scanning works the same

#### Scenario: Closing
- **WHEN** the user closes the scanner, by its button or the device's back action
- **THEN** the home page is shown again with the browser's bars, and the camera is released

## ADDED Requirements

### Requirement: Read a code by its finder patterns
The scanner SHALL locate a code in a camera picture by its finder patterns and color strip, whatever the version of the code, and MUST NOT depend on corner markers.

#### Scenario: Code without markers
- **WHEN** a code of the new layout is held steadily in view
- **THEN** the original content is shown, as for any other code

#### Scenario: Code with markers
- **WHEN** a code of an earlier layout is held steadily in view
- **THEN** the original content is shown, and its corner markers play no part in finding it

#### Scenario: Preview and position
- **WHEN** a code of any version is in view
- **THEN** its position is shown on the live picture, and an image in it can be previewed over the code
