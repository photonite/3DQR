# color-qr-camera-scan Specification

## Purpose

Reads an 8-color QR code from a live camera picture, so that a code can be read by pointing a phone or camera at it, without taking and uploading a photo.

## Requirements

### Requirement: Scan a code with the camera
The UI SHALL offer to scan with the camera, preferring a rear camera, show the live picture, and show the data once a code in the picture has been read.

#### Scenario: Code in view
- **WHEN** the user starts a scan and holds a code with up to 57 modules per side steadily in view
- **THEN** the original content is shown, and the scan stops unless the content is previewed over the code

#### Scenario: Markers found
- **WHEN** a code is found in the picture
- **THEN** the corners of its squares are marked on the live picture

#### Scenario: No code in view
- **WHEN** the picture shows no readable code
- **THEN** scanning continues and no data is shown

#### Scenario: Scan again
- **WHEN** the user chooses to scan again after a read
- **THEN** the previous result is removed and scanning restarts

### Requirement: Camera use ends with the scan
The system MUST release the camera when a code has been read and no preview is shown over it, when the user stops the scan and when the user leaves the page.

#### Scenario: Stop
- **WHEN** the user stops a scan
- **THEN** the live picture disappears and the camera is no longer in use

#### Scenario: Closing a preview
- **WHEN** the user closes the scanner while an image is previewed
- **THEN** the camera is no longer in use

### Requirement: Explain an unusable camera
The UI SHALL say why scanning cannot start, and uploading a photo SHALL remain possible.

#### Scenario: Permission refused
- **WHEN** the user refuses access to the camera
- **THEN** a message says that access was refused

#### Scenario: Insecure address
- **WHEN** the page is opened over plain HTTP from another device
- **THEN** a message says that the camera needs HTTPS

### Requirement: Full-screen scanning on phones
On a phone-sized screen the live picture SHALL fill the device's whole screen while scanning, without the browser's bars, where the browser allows it, and the browser window otherwise. There SHALL be a way to close it, and the corners of a found code SHALL be drawn where they appear in the picture.

#### Scenario: Scanning on a phone
- **WHEN** the user starts a scan on a phone
- **THEN** the camera picture fills the device's screen, with the address bar and system bars hidden, and a close button is visible

#### Scenario: Browser without full screen
- **WHEN** the browser cannot or will not go full screen
- **THEN** the camera picture fills the browser window and scanning works the same

#### Scenario: Closing
- **WHEN** the user closes the scanner, by its button or the device's back action
- **THEN** the home page is shown again with the browser's bars, and the camera is released

### Requirement: Act on a scanned result
After a successful scan the UI SHALL show the result over the page and let the user copy text or download a file, scan again or close it.

#### Scenario: Copy
- **WHEN** the user copies a scanned text
- **THEN** the text is on the clipboard and the UI confirms it

#### Scenario: Scanned file
- **WHEN** the scanned code carries a file
- **THEN** its name and size are shown and it can be downloaded

#### Scenario: Close
- **WHEN** the user closes the result
- **THEN** the home page is shown without the result

### Requirement: Choose to detect images
The scanner SHALL offer a "Detect images" checkbox, off until the user turns it on, and remember the choice on that device.

#### Scenario: Off
- **WHEN** the checkbox is off and a code holding an image is read
- **THEN** the scan stops and the result is shown over the page

#### Scenario: Remembered
- **WHEN** the user turns the checkbox on and opens the app again
- **THEN** it is still on

#### Scenario: Not an image
- **WHEN** the checkbox is on and the code read holds no image
- **THEN** the scan stops and the result is shown over the page

### Requirement: Preview an image over the code
With detection on, a code holding an image SHALL have the image drawn over it in the live picture, following the code's position and tilt, with a button below to download it.

#### Scenario: Preview
- **WHEN** a code holding an image is read
- **THEN** the image covers the code in the live picture, keeping its proportions, and its name, size and download button are shown below

#### Scenario: Code moves
- **WHEN** the code moves or turns in the picture
- **THEN** the image moves with it

#### Scenario: Code leaves
- **WHEN** the code is no longer in the picture
- **THEN** the image is removed from the picture and the download button remains

#### Scenario: Another code
- **WHEN** a different code takes its place
- **THEN** the earlier image is replaced once the new code is read, or the new code's result is shown if it holds no image

#### Scenario: Download
- **WHEN** the user downloads the previewed image
- **THEN** the file is saved and the scanner stays open

### Requirement: Scan a protected code
An encrypted code SHALL stop the scan like any other code. With the right password entered before scanning, its content SHALL be treated as that of an unprotected code, including preview over the code.

#### Scenario: Without a password
- **WHEN** an encrypted code is scanned with no password or a wrong one
- **THEN** the camera is released and the result over the page says that the code is encrypted, or that the password is wrong, with a field to unlock it

#### Scenario: Protected picture
- **WHEN** "Detect images" is on, the password was entered, and an encrypted code holding an image is scanned
- **THEN** the image is previewed over the code

#### Scenario: Unlocked in the result
- **WHEN** an encrypted code holding an image is unlocked in the result
- **THEN** the picture is shown in the result, and scanning does not restart

#### Scenario: Replaced by a code with another password
- **WHEN** a previewed code is replaced by one the entered password does not open
- **THEN** the result for the new code is shown

### Requirement: Leave an unreadable frame quickly
The scanner SHALL spend no more on a frame it cannot read than on one it can, so that the next frame is looked at without a noticeable wait.

#### Scenario: Blurred code
- **WHEN** a code of 121 squares per side is in view but too blurred to read
- **THEN** the scanner keeps taking new frames several times a second on the development computer

#### Scenario: Stop while reading
- **WHEN** the user stops the scan while unreadable frames are being tried
- **THEN** the scanner closes at once

### Requirement: Build a code from several frames
The scanner SHALL keep what it has read of a code from earlier frames and complete it from later ones. It MUST return content only when the whole passes its integrity check.

#### Scenario: Parts readable at different moments
- **WHEN** no single frame can be read whole, but every part of the code is readable in some frame
- **THEN** the content is shown

#### Scenario: Code changed
- **WHEN** another code takes its place while parts of the first are held
- **THEN** no mixture of the two is returned, and the new code is read

### Requirement: Read a code by its finder patterns
The scanner SHALL locate a code in a camera picture by its finder patterns and color strip, whatever the version of the code, and MUST NOT depend on corner markers.

#### Scenario: Code without markers
- **WHEN** a code of the new layout is held steadily in view
- **THEN** the original content is shown, as for any other code

#### Scenario: Code with markers
- **WHEN** a code of an earlier layout is held steadily in view
- **THEN** the original content is shown, and its corner markers play no part in finding it

#### Scenario: Preview and position
- **WHEN** a code of any version is in view
- **THEN** its position is shown on the live picture, and an image in it can be previewed over the code

### Requirement: Give the camera the panel on a computer
While the camera is open on a computer screen, the camera picture SHALL take the full width of the reading panel, and the upload button and the password field MUST be hidden until the scan ends.

#### Scenario: Scanning on a computer
- **WHEN** the user starts a scan on a computer screen
- **THEN** the picture spans the panel's width and only the scan's own controls are shown with it

#### Scenario: Scan ended
- **WHEN** the scan is stopped or a code has been read
- **THEN** the upload button and the password field are shown again
