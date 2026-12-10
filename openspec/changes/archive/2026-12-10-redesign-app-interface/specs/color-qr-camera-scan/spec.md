# Spec Delta

## ADDED Requirements

### Requirement: Full-screen scanning on phones
On a phone-sized screen the live picture SHALL fill the device's whole screen while scanning, without the browser's bars, where the browser allows it, and the browser window otherwise. There SHALL be a way to close it, and found markers SHALL be drawn where they appear in the picture.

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
After a successful scan the UI SHALL show the result over the page and let the user copy text, scan again or close it.

#### Scenario: Copy
- **WHEN** the user copies a scanned text
- **THEN** the text is on the clipboard and the UI confirms it

#### Scenario: Close
- **WHEN** the user closes the result
- **THEN** the home page is shown without the result
