# Spec Delta

## ADDED Requirements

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
