## MODIFIED Requirements

### Requirement: Reference strip and corner markers
Every generated image SHALL carry a strip of all 8 colors on a white background, apart from the module grid, at the same position relative to the grid for every code size. A generated image MUST NOT carry corner markers: the code is found by the finder patterns of its own layers. The white around the grid SHALL be no wider than the QR quiet zone, apart from the band that holds the strip.

#### Scenario: Layout
- **WHEN** data of any size is encoded
- **THEN** the strip appears at the same position relative to the grid, with white between it and the grid, and the grid has no corner markers around it

#### Scenario: Share of the image
- **WHEN** a code of 121 squares per side is encoded
- **THEN** the grid takes at least 90% of the image's width

### Requirement: Earlier 8-color codes
The system SHALL still decode codes of format versions 2 and 3, which have four corner markers, from their image or a photo of them.

#### Scenario: Version 2 image
- **WHEN** an image made before this format is decoded
- **THEN** the original bytes are returned

#### Scenario: Version 3 image
- **WHEN** an image of a code with corner markers made before this layout is decoded
- **THEN** the original bytes are returned
