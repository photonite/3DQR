# color-qr-codec Specification

## Purpose

Stores data in an 8-color QR code image and recovers it exactly, so that more data fits than in a black and white QR code of the same size.

## Requirements

### Requirement: Exact round trip
The system SHALL decode an unmodified image it generated back to exactly the bytes that were encoded.

#### Scenario: Short text
- **WHEN** the UTF-8 bytes of a short text, including non-Latin characters and emoji, are encoded and the image is decoded
- **THEN** the decoded bytes equal the input bytes

#### Scenario: Arbitrary binary data
- **WHEN** data containing all 256 byte values is encoded and decoded
- **THEN** the decoded bytes equal the input bytes

#### Scenario: Maximum capacity
- **WHEN** data of exactly the maximum size for an error correction level is encoded and decoded
- **THEN** the decoded bytes equal the input bytes

### Requirement: Selectable error correction
The system SHALL support the QR error correction levels L, M, Q and H, using M when none is chosen.

#### Scenario: Default level
- **WHEN** data is encoded without choosing a level
- **THEN** the code uses level M

#### Scenario: Chosen level
- **WHEN** data is encoded at any of the four levels and the image is decoded
- **THEN** the decoded bytes equal the input bytes without the decoder being told the level

### Requirement: Capacity limit
The system SHALL accept up to 8850 bytes at level L, 6984 at M, 4980 at Q and 3810 at H, and MUST reject larger or empty input with an error instead of producing an image.

#### Scenario: Input too large
- **WHEN** the input is one byte larger than the maximum for the chosen level
- **THEN** encoding fails with an error that states the maximum size

#### Scenario: Empty input
- **WHEN** the input is empty
- **THEN** encoding fails with an error

### Requirement: Invalid images are rejected
The system MUST report an error, and MUST NOT return data, when an image is not a readable color QR code of a supported format version or its data fails the integrity check.

#### Scenario: Ordinary black and white QR code
- **WHEN** a standard black and white QR code image is decoded
- **THEN** decoding fails with a "not a color QR code" error

#### Scenario: Unrelated image
- **WHEN** an image containing no QR code is decoded
- **THEN** decoding fails with an error

#### Scenario: Corrupted data
- **WHEN** the recovered data does not match its stored checksum
- **THEN** decoding fails and no data is returned

### Requirement: 8-color format
The system SHALL render a code as a square module grid using only white, yellow, cyan, lime, magenta, red, blue and black, where each color stands for one 3-bit value.

#### Scenario: Only table colors are used
- **WHEN** any data is encoded
- **THEN** every pixel of the image is exactly one of the 8 colors

#### Scenario: Finder patterns stay black and white
- **WHEN** any data is encoded
- **THEN** the three finder patterns are pure black and white

### Requirement: Reference strip and corner markers
Every generated image SHALL carry a strip of all 8 colors and four black corner markers on a white background, at the same relative positions for every code size and apart from the module grid.

#### Scenario: Layout
- **WHEN** data of any size is encoded
- **THEN** the markers and the strip appear at the same relative positions, with white between them and the code

### Requirement: Earlier 16-color images
The system SHALL still decode unmodified images of the 16-color format version 1.

#### Scenario: Version 1 image
- **WHEN** a 16-color image made before this format is decoded
- **THEN** the original bytes are returned
