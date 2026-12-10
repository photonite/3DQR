# color-qr-web-ui Specification

## Purpose

Lets a person generate color QR code images from text and read them back in a web browser, without sending their data anywhere.

## Requirements

### Requirement: Generate from text
The UI SHALL turn entered text into a color QR code preview, with a choice of error correction level, and let the user download it as a PNG.

#### Scenario: Generate and download
- **WHEN** the user enters text and generates a code
- **THEN** the code is shown and can be downloaded as a PNG that decodes to the same text

#### Scenario: Text too long
- **WHEN** the text exceeds the capacity of the chosen level
- **THEN** an error states the limit and no code is offered for download

### Requirement: Show capacity use
The UI SHALL show the size of the entered text in UTF-8 bytes against the maximum for the chosen level.

#### Scenario: Typing updates the count
- **WHEN** the user changes the text or the level
- **THEN** the byte count and maximum update

### Requirement: Read an uploaded image
The UI SHALL decode a PNG or JPEG chosen by the user and show the recovered text. A photo SHALL be read without help when its markers are found. When they are not found or the reading fails, the UI SHALL show the photo and ask the user to mark the four corner markers.

#### Scenario: Valid code
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the original text is shown without any marking

#### Scenario: Photo
- **WHEN** the user uploads a photo of a code and its markers are found
- **THEN** the original text is shown without any marking, and the photo shows where the markers were found

#### Scenario: Manual marking
- **WHEN** the markers are not found and the user marks them
- **THEN** the original text is shown

#### Scenario: Marking again
- **WHEN** reading a marked photo fails or the user chooses to start over
- **THEN** the marks are cleared and can be placed again without uploading the photo again

#### Scenario: Unreadable image
- **WHEN** the user uploads a file that is not a PNG or JPEG
- **THEN** an error message is shown and no text from an earlier upload remains

#### Scenario: Data that is not text
- **WHEN** the decoded bytes are not valid UTF-8
- **THEN** the UI says the content is binary and states its size

### Requirement: Local processing
The UI SHALL encode and decode in the browser and MUST NOT send entered text, uploaded images or camera pictures over the network.

#### Scenario: No network use
- **WHEN** the loaded app generates and reads a code
- **THEN** no request carries the data, and no request goes to a third-party host

#### Scenario: Camera scan
- **WHEN** the loaded app scans a code with the camera
- **THEN** no request carries any part of the picture or the data

### Requirement: Responsive while reading
The UI SHALL remain usable while it reads a photo or camera picture.

#### Scenario: Failing photo
- **WHEN** a photo takes several seconds to fail
- **THEN** the page keeps responding to input during that time

#### Scenario: Another file chosen
- **WHEN** the user chooses another file while one is being read
- **THEN** only the result for the new file is shown
