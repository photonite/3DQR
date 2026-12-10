# Spec Delta

## ADDED Requirements

### Requirement: Generate from a file
The UI SHALL let the user choose between text and a file when creating, and turn one chosen file into a color QR code that carries its name.

#### Scenario: Generate from a file
- **WHEN** the user chooses a file and generates a code
- **THEN** the code is shown, and reading it gives back the file with its name

#### Scenario: File too large
- **WHEN** the file's stored size exceeds the capacity of the chosen level
- **THEN** an error states the limit and no code is offered for download

### Requirement: Receive a file
When a code carries a file, the UI SHALL show its name and size and let the user download it under that name. It SHALL also show the content when it is text. It MUST NOT run the content or display it as a web page.

#### Scenario: Download
- **WHEN** a code carrying a file is read and the user downloads it
- **THEN** the downloaded file has the original name and bytes

#### Scenario: Web page or script as a file
- **WHEN** a code carries an HTML or SVG file
- **THEN** it is shown only as plain text and offered as a download

### Requirement: Warn about codes hard to scan
The UI SHALL say that a code may be hard to scan with a camera when it has more than 89 squares per side, and still offer it.

#### Scenario: Large code
- **WHEN** a generated code has more than 89 squares per side
- **THEN** the warning is shown with the code, which can still be downloaded

#### Scenario: Small code
- **WHEN** a generated code has 89 squares per side or fewer
- **THEN** no warning is shown

## MODIFIED Requirements

### Requirement: Generate from text
The UI SHALL turn entered text into a color QR code preview, with a choice of error correction level, and let the user download it as a PNG.

#### Scenario: Generate and download
- **WHEN** the user enters text and generates a code
- **THEN** the code is shown and can be downloaded as a PNG that decodes to the same text

#### Scenario: Text too long
- **WHEN** the text's stored size exceeds the capacity of the chosen level
- **THEN** an error states the limit and no code is offered for download

### Requirement: Show capacity use
The UI SHALL show the original size of the text or file in bytes, and its stored size against the maximum for the chosen level.

#### Scenario: Typing updates the count
- **WHEN** the user changes the text, the file or the level
- **THEN** the original size, stored size and maximum update

#### Scenario: Compressible content
- **WHEN** the content is stored compressed
- **THEN** both the original and the smaller stored size are shown

### Requirement: Read an uploaded image
The UI SHALL decode a PNG or JPEG chosen by the user and show the recovered content. A photo SHALL be read without help when its markers are found. When they are not found or the reading fails, the UI SHALL show the photo and ask the user to mark the four corner markers.

#### Scenario: Valid code
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the original content is shown without any marking

#### Scenario: Photo
- **WHEN** the user uploads a photo of a code and its markers are found
- **THEN** the original content is shown without any marking, and the photo shows where the markers were found

#### Scenario: Manual marking
- **WHEN** the markers are not found and the user marks them
- **THEN** the original content is shown

#### Scenario: Marking again
- **WHEN** reading a marked photo fails or the user chooses to start over
- **THEN** the marks are cleared and can be placed again without uploading the photo again

#### Scenario: Unreadable image
- **WHEN** the user uploads a file that is not a PNG or JPEG
- **THEN** an error message is shown and no content from an earlier upload remains

#### Scenario: Data that is not text
- **WHEN** the decoded bytes are not a file and not valid UTF-8
- **THEN** the UI says the content is binary, states its size and offers to download it

### Requirement: Local processing
The UI SHALL encode and decode in the browser and MUST NOT send entered text, chosen files, uploaded images or camera pictures over the network.

#### Scenario: No network use
- **WHEN** the loaded app generates and reads a code
- **THEN** no request carries the data, and no request goes to a third-party host

#### Scenario: Camera scan
- **WHEN** the loaded app scans a code with the camera
- **THEN** no request carries any part of the picture or the data
