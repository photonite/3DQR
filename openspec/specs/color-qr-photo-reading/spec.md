# color-qr-photo-reading Specification

## Purpose

Recovers the data of an 8-color QR code from a photo of it, so that a code can be read without the original image file.

## Requirements

### Requirement: Read from a photo
Given a photo of a version 2 code and the positions of its four corner markers, the system SHALL return exactly the encoded bytes without being told the code's size or error correction level.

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
