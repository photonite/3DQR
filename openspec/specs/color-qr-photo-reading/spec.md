# color-qr-photo-reading Specification

## Purpose

Recovers the data of an 8-color QR code from a photo of it, so that a code can be read without the original image file.

## Requirements

### Requirement: Read from a photo
Given a photo of a version 2 or 3 code and the positions of its four corner markers, the system SHALL return exactly the encoded content without being told the code's size or error correction level.

#### Scenario: Straight photo
- **WHEN** a photo shows the whole code with its markers and strip
- **THEN** the decoded bytes equal the encoded bytes

#### Scenario: Tilted and curved
- **WHEN** the code is photographed at an angle on a curved screen, with up to 57 modules per side
- **THEN** the decoded bytes equal the encoded bytes

#### Scenario: Color cast
- **WHEN** the photo shifts all colors in a consistent way
- **THEN** the colors are named by comparison with the photographed strip and the data is recovered

#### Scenario: Imprecise marking
- **WHEN** a marker is marked off center but on the marker
- **THEN** the data is still recovered

### Requirement: Unreadable photos are rejected
The system MUST report an error, and MUST NOT return data, when a photo cannot be decoded or its data fails the integrity check.

#### Scenario: Wrong markers
- **WHEN** the marked positions are not the code's markers
- **THEN** reading fails with an error

#### Scenario: Too blurred
- **WHEN** more modules are misread than error correction can repair
- **THEN** reading fails and no data is returned

### Requirement: Find the corner markers
Given a photo of a version 2 or 3 code, the system SHALL find the centers of its four corner markers and tell which is which, without help from the user, whatever way up the photo is.

#### Scenario: Tilted photo
- **WHEN** a code is photographed at an angle on a screen
- **THEN** the four marker centers are found and the data can be read from them

#### Scenario: Rotated photo
- **WHEN** the code appears turned by any angle, including upside down
- **THEN** the markers are found in their order as seen on the code

#### Scenario: Cluttered surroundings
- **WHEN** the photo also shows dark objects and a dark screen edge
- **THEN** the markers of the code are found

### Requirement: No false detection
The system MUST report that no markers were found when a photo does not show a whole code with its markers and color strip.

#### Scenario: No code
- **WHEN** the photo does not contain a color QR code
- **THEN** no markers are reported

#### Scenario: Marker hidden
- **WHEN** one of the four markers is covered or outside the picture
- **THEN** no markers are reported
