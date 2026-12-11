## ADDED Requirements

### Requirement: Give the camera the panel on a computer
While the camera is open on a computer screen, the camera picture SHALL take the full width of the reading panel, and the upload button and the password field MUST be hidden until the scan ends.

#### Scenario: Scanning on a computer
- **WHEN** the user starts a scan on a computer screen
- **THEN** the picture spans the panel's width and only the scan's own controls are shown with it

#### Scenario: Scan ended
- **WHEN** the scan is stopped or a code has been read
- **THEN** the upload button and the password field are shown again
