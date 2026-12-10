# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Capacity limit
The system SHALL accept up to 8850 bytes at level L, 6984 at M, 4980 at Q and 3810 at H, and MUST reject larger or empty input with an error instead of producing an image.

#### Scenario: Input too large
- **WHEN** the input is one byte larger than the maximum for the chosen level
- **THEN** encoding fails with an error that states the maximum size

#### Scenario: Empty input
- **WHEN** the input is empty
- **THEN** encoding fails with an error

## REMOVED Requirements

### Requirement: Fixed 16-color format
**Reason**: Photo tests support 8 colors, and 16 colors have not been shown to work beyond small codes.
**Migration**: Generate codes again for the 8-color format. Existing 16-color images still decode.
