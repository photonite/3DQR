# color-qr-codec Specification

## Purpose

Stores data in a 16-color QR code image and recovers it exactly, so that more data fits than in a black and white QR code of the same size.

## Requirements

### Requirement: Fixed 16-color format
The system SHALL render a code as a square module grid with a white quiet zone of at least 4 modules, using only the colors of the format's color table, where each color stands for one 4-bit value.

#### Scenario: Only table colors are used
- **WHEN** any data is encoded
- **THEN** every pixel of the image is exactly one of the 16 table colors

#### Scenario: Finder patterns stay black and white
- **WHEN** any data is encoded
- **THEN** the three finder patterns are pure black and white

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
The system SHALL accept up to 11803 bytes at level L, 9315 at M, 6643 at Q and 5083 at H, and MUST reject larger or empty input with an error instead of producing an image.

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
