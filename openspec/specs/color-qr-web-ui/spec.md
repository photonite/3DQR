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

### Requirement: Tab icon follows the device
The browser tab's icon SHALL use the light version when the device is set to light and the dark version when it is set to dark. The app's theme switch does not change it.

#### Scenario: Light device
- **WHEN** the device is set to light
- **THEN** the tab icon has a dark fourth square

#### Scenario: Dark device
- **WHEN** the device is set to dark
- **THEN** the tab icon has a white fourth square

### Requirement: Header icon follows the theme
The header SHALL show the app's icon in a light or a dark version, matching the theme in use.

#### Scenario: Light theme
- **WHEN** the light theme is shown
- **THEN** the header shows the light version of the icon, with a dark fourth square

#### Scenario: Dark theme
- **WHEN** the dark theme is shown, chosen or taken from the device
- **THEN** the header shows the dark version of the icon, with a white fourth square

### Requirement: Separate reading and creating
The UI SHALL offer reading a code on the home page and creating a code on its own page, with navigation between them on every page.

#### Scenario: Opening the app
- **WHEN** the user opens the home page
- **THEN** scanning and uploading a photo are offered, and no code generator is shown

#### Scenario: Going to create
- **WHEN** the user chooses to create a code
- **THEN** the page for creating a code is shown at its own address

### Requirement: Responsive layout
The UI SHALL be usable without sideways scrolling on screens from 320 pixels wide to a desktop, with navigation within thumb reach on phones.

#### Scenario: Phone
- **WHEN** a page is viewed 390 pixels wide
- **THEN** all controls are visible without sideways scrolling and the navigation is at the bottom

#### Scenario: Desktop
- **WHEN** a page is viewed 1280 pixels wide
- **THEN** the navigation is at the top

### Requirement: Light and dark themes
The UI SHALL follow the device's light or dark setting by default and SHALL let the user choose system, light or dark, remembering the choice on that device.

#### Scenario: Default
- **WHEN** no choice has been made and the device is set to dark
- **THEN** the dark theme is shown

#### Scenario: Remembered choice
- **WHEN** the user chooses light and reloads the page
- **THEN** the light theme is shown from the start

#### Scenario: Codes stay readable
- **WHEN** a code is generated in the dark theme
- **THEN** it is shown on white with its margin, and the downloaded image is the same as in the light theme

### Requirement: Show the code full screen
The UI SHALL let the user show a generated code as large as the screen allows, on white, and return from it.

#### Scenario: Open and close
- **WHEN** the user opens the full-screen view and then closes it
- **THEN** the code fills the screen while open, and the page is unchanged afterwards

### Requirement: Motion respects the device
The UI SHALL use animation to show what changed, and MUST reduce it when the device asks for reduced motion.

#### Scenario: Reduced motion
- **WHEN** the device asks for reduced motion
- **THEN** no element moves or loops, and every function still works
