## ADDED Requirements

### Requirement: Read a photo by its finder patterns
Given a photo of a code of any version, the system SHALL find the code by its finder patterns and color strip and return exactly the encoded content, without being told the code's position, size or error correction level, and without using corner markers.

#### Scenario: Straight photo
- **WHEN** a photo shows the whole code with its strip
- **THEN** the decoded bytes equal the encoded bytes

#### Scenario: Tilted and curved
- **WHEN** the code is photographed at an angle on a curved screen, with up to 57 modules per side
- **THEN** the decoded bytes equal the encoded bytes

#### Scenario: Color cast
- **WHEN** the photo shifts all colors in a consistent way
- **THEN** the colors are named by comparison with the photographed strip and the data is recovered

#### Scenario: Earlier layout
- **WHEN** the photo shows a code of version 2 or 3
- **THEN** the decoded bytes equal the encoded bytes

### Requirement: Photos without a readable code are rejected
The system MUST report an error, and MUST NOT return data, when a photo cannot be decoded or its data fails the integrity check.

#### Scenario: Too blurred
- **WHEN** more modules are misread than error correction can repair
- **THEN** reading fails and no data is returned

#### Scenario: No code
- **WHEN** the photo does not contain a color QR code
- **THEN** reading fails with an error

## REMOVED Requirements

### Requirement: Read from a photo
**Reason**: Its scenarios about marking corners no longer apply, so the requirement is replaced by "Read a photo by its finder patterns".

### Requirement: Unreadable photos are rejected
**Reason**: Its scenarios about marking corners no longer apply, so the requirement is replaced by "Photos without a readable code are rejected".

### Requirement: Find the corner markers
**Reason**: Codes are found by their finder patterns, and corner markers are ignored.

### Requirement: No false detection
**Reason**: It was about four markers; a photo without a code now fails with the error above.
