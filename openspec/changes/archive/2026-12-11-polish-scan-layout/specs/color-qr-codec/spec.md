## MODIFIED Requirements

### Requirement: Reference strip and corner markers
Every generated image SHALL carry a strip of all 8 colors on a white background, apart from the module grid, at the same position relative to the grid for every code size, as wide as the grid. A generated image MUST NOT carry corner markers: the code is found by the finder patterns of its own layers. The white around the strip and the grid SHALL be equally wide on all four sides and no wider than the QR quiet zone. Every square SHALL be drawn a whole number of pixels wide.

#### Scenario: Layout
- **WHEN** data of any size is encoded
- **THEN** the strip appears at the same position relative to the grid, with white between it and the grid, and the grid has no corner markers around it

#### Scenario: Share of the image
- **WHEN** a code of 121 squares per side is encoded
- **THEN** the grid takes at least 90% of the image's width

#### Scenario: Even squares
- **WHEN** a code is encoded
- **THEN** every line of its finder patterns is equally wide, in whole pixels

#### Scenario: Strip width
- **WHEN** a code is encoded
- **THEN** the strip starts and ends at the grid's left and right edges
