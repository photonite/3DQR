# Spec Delta

## ADDED Requirements

### Requirement: Find the corner markers
Given a photo of a version 2 code, the system SHALL find the centers of its four corner markers and tell which is which, without help from the user, whatever way up the photo is.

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
