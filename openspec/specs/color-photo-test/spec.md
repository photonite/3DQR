# color-photo-test Specification

## Purpose

Measures how reliably the colors of a color code can be told apart in photos, and which reading methods help, so that decisions about camera reading rest on data.

## Requirements

### Requirement: Test charts
The app SHALL show charts of 25, 33, 41, 57 and 97 squares per side in 16 or 8 colors, each with four corner markers and a strip of its colors. The chart for a given size and palette MUST always be the same.

#### Scenario: Choosing a chart
- **WHEN** the user selects a size and a palette
- **THEN** that chart is shown, using only the colors of that palette

#### Scenario: Balanced content
- **WHEN** a chart is generated
- **THEN** the number of squares of any two colors differs by at most one

#### Scenario: Earlier photos stay usable
- **WHEN** a photo of a 16-color chart of size 25, 57 or 97 taken before this requirement's other sizes and palettes existed is analyzed
- **THEN** it is compared with the same chart content as before

### Requirement: Photo input
The app SHALL accept a JPEG or PNG photo and let the user mark the four corner markers in a stated order, with the option to start over.

#### Scenario: Marking corners
- **WHEN** the user has uploaded a photo and marked all four corners
- **THEN** the chart selected by the user is analyzed

#### Scenario: Tilted photo
- **WHEN** the chart was photographed at an angle and its corners are marked correctly
- **THEN** each square is read from its own position in the photo

#### Scenario: Unsupported file
- **WHEN** the user uploads a file the browser cannot open as a JPEG or PNG
- **THEN** an error names the accepted formats and no earlier report remains

### Requirement: Recognition report
The app SHALL report, for each reading method: overall accuracy, accuracy per color, confused color pairs ordered by frequency, and the error rate and estimated codeword damage of each bit layer (4 for 16 colors, 3 for 8).

#### Scenario: Exact image
- **WHEN** the chart image itself is analyzed instead of a photo
- **THEN** every method reports 100% accuracy and no confused pairs

#### Scenario: Color cast
- **WHEN** a photo shifts all colors in a consistent way
- **THEN** methods that compare with the strip use the shifted strip colors

#### Scenario: Likely wrong input
- **WHEN** the strip method's accuracy is below four times that of random guessing
- **THEN** the report warns that the size, palette or corner order may be wrong

### Requirement: Compared reading methods
The report SHALL show, beside the fixed table and strip methods, each of these applied alone to the strip method, and all together: corner refinement, local grid adjustment, a smaller sampled area, neighbor bleed correction, a perceptual color distance and lighting correction.

#### Scenario: Imprecise clicks
- **WHEN** a corner is clicked off center but on its marker
- **THEN** corner refinement samples from the marker's center

#### Scenario: Curved image
- **WHEN** the middle of the chart is displaced from where the four corners put it, by less than one square
- **THEN** local grid adjustment reads more squares correctly than the strip method

#### Scenario: Uneven lighting
- **WHEN** one side of the photo is darker than the other
- **THEN** lighting correction reads more squares correctly than the strip method

### Requirement: Methods do not use the answers
A reading method MUST NOT use the chart's expected square colors, so that its result could be achieved on a code whose content is unknown.

#### Scenario: Different content
- **WHEN** a photo shows a chart whose squares differ from the selected one only in content
- **THEN** every method reads the colors actually shown, and only the scores are low

### Requirement: Sampling diagnostics
The report SHALL state how many photo pixels wide a square is and show accuracy for each region of the chart.

#### Scenario: Local errors
- **WHEN** errors are concentrated in one part of the chart
- **THEN** that region shows lower accuracy than the others

### Requirement: Report download
The app SHALL let the user download a report as a file that includes the chart size and palette, every method's results and confusion counts, and the color read in every square.

#### Scenario: Download
- **WHEN** a report is shown and the user downloads it
- **THEN** the file contains the same results as the screen

### Requirement: Photos stay local
The app MUST process photos in the browser and MUST NOT send them or their results over the network.

#### Scenario: No network use
- **WHEN** a photo is analyzed
- **THEN** no request carries the photo or the report
