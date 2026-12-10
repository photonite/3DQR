# Spec Delta

## ADDED Requirements

### Requirement: Show the uploaded image
The UI SHALL show the image the user uploaded, whole, no wider than its space and no taller than the window.

#### Scenario: Generated PNG
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the image is shown together with its content

#### Scenario: Large photo
- **WHEN** the user uploads a photo larger than the window
- **THEN** the whole photo is visible without scrolling it sideways, and it is no taller than the window

#### Scenario: Marking on the scaled image
- **WHEN** the user marks the four corner markers on the scaled photo
- **THEN** the original content is shown

#### Scenario: Another file
- **WHEN** the user uploads another file
- **THEN** the earlier image and result are replaced

### Requirement: Same width on every page
The header and the page's panels SHALL keep the same width and position when the user moves between pages.

#### Scenario: Switching pages
- **WHEN** the user moves from reading to creating or back, on a screen 1280 pixels wide
- **THEN** the header and panels are as wide as before and in the same place

### Requirement: Result beside the image
On a wide screen the UI SHALL show the result of an uploaded image beside it, and on a narrow screen below it.

#### Scenario: Wide screen
- **WHEN** an image is read on a screen 1280 pixels wide
- **THEN** the content is shown to the side of the image

#### Scenario: Narrow screen
- **WHEN** an image is read on a screen 390 pixels wide
- **THEN** the content is shown below the image, without sideways scrolling
