# Spec Delta

## ADDED Requirements

### Requirement: Preview received images
When the content read is a PNG, JPEG, WebP or GIF image, judged by its bytes, the UI SHALL show the picture in the upload result and the scan result, and still offer the download.

#### Scenario: Image file
- **WHEN** a code carrying a PNG file is read
- **THEN** the picture is shown with its name, size and a download button

#### Scenario: Wrong name
- **WHEN** a code carries a file named as a picture whose bytes are not one
- **THEN** no picture is shown and the file can be downloaded

#### Scenario: SVG
- **WHEN** a code carries an SVG file
- **THEN** it is shown only as plain text and offered as a download

#### Scenario: Enormous dimensions
- **WHEN** an image states a width or height above 4096 pixels
- **THEN** it is not previewed and can be downloaded
