# Spec Delta

## ADDED Requirements

### Requirement: Say what things do
The Read and Create pages SHALL say in short text on the page what each page and way of reading is for, without needing hover.

#### Scenario: First visit on a phone
- **WHEN** the user opens either page on a touch screen
- **THEN** what to do is readable without tapping anything

### Requirement: Explain settings on request
Error correction, the stored size, protecting a code, and reading a protected one SHALL each have a "?" button that shows a short explanation by tap, click or keyboard.

#### Scenario: Open and close
- **WHEN** the user activates a "?" button and then presses Escape or taps elsewhere
- **THEN** the explanation is shown and then closed, and no entry or setting has changed

#### Scenario: Screen reader
- **WHEN** a screen reader reaches a "?" button
- **THEN** it says what the button explains

### Requirement: Count the characters typed
The Create page SHALL show how many characters the text has, counting an emoji or an accented letter as one.

#### Scenario: Typing
- **WHEN** the user types or removes text
- **THEN** the number inside the text box follows

### Requirement: State the file limits
The Create page SHALL say on the upload button how large a file may be, and that a file can also be dropped on the panel.

#### Scenario: Before choosing
- **WHEN** the Create page is opened
- **THEN** the upload button states the largest size a file may be

### Requirement: Keep the ways of reading together
The Read page SHALL offer camera scanning, image upload and the password in one panel: the two ways of reading side by side on a wide screen and one under the other on a narrow one.

#### Scenario: Wide screen
- **WHEN** the home page is viewed 1280 pixels wide
- **THEN** scanning and uploading are next to each other, with the password in the same panel

#### Scenario: Centered
- **WHEN** the home page is opened and its content is shorter than the screen
- **THEN** the panel and its title are in the middle of the space between the header and the footer

#### Scenario: Large buttons
- **WHEN** the user taps or clicks anywhere on the box for scanning or for uploading
- **THEN** the camera starts, or the picker for an image opens

#### Scenario: Scanning in the page
- **WHEN** the camera is scanning inside the page
- **THEN** the camera picture takes the panel's full width

#### Scenario: Image uploaded
- **WHEN** the user has chosen or dropped an image
- **THEN** both buttons and the password box give way to a "Clear" button, and the image and its result take the panel's full width

#### Scenario: Clear
- **WHEN** the user activates "Clear"
- **THEN** the image and its result are removed and both buttons and the password box return

#### Scenario: Encrypted image without a password
- **WHEN** an encrypted image is uploaded and the password box was not ticked
- **THEN** the page has one password field, the one that unlocks the result

### Requirement: Show a password with an eye
Every password field SHALL have an eye button that shows and hides what was typed, named for screen readers and saying whether it is on.

#### Scenario: Show and hide
- **WHEN** the user activates the eye button twice
- **THEN** the password is shown with the eye struck out, then hidden again, and the typed text is unchanged

### Requirement: Keep password managers away
Password fields SHALL be masked and SHALL be presented so that password managers do not take them for a sign-in.

#### Scenario: Typing a code's password
- **WHEN** the user types a password to protect or unlock a code
- **THEN** the characters are hidden, and the browser does not offer to save the password or fill in a saved one

### Requirement: Show the code beside the form
On a wide screen the Create page SHALL show the generated code beside the form, and on a narrow screen below it.

#### Scenario: Centered
- **WHEN** the Create page is opened and its content is shorter than the screen
- **THEN** the panel and its title are in the middle of the space between the header and the footer

#### Scenario: Before generating
- **WHEN** the Create page is viewed 1280 pixels wide and no code has been made
- **THEN** the space beside the form says that the code will appear there

#### Scenario: Generated
- **WHEN** a code is generated on a wide screen
- **THEN** it appears beside the form with its full-screen and download controls, without scrolling past the form

#### Scenario: Narrow screen
- **WHEN** the Create page is viewed 390 pixels wide
- **THEN** no empty space is kept for a code, and a generated one appears below the form

### Requirement: Show how full the code is
The Create page SHALL show the stored size as a bar against the most the chosen level holds, together with the numbers.

#### Scenario: Filling up
- **WHEN** the content, the level or the password box changes
- **THEN** the bar changes with the numbers

#### Scenario: Too much
- **WHEN** the stored size is more than the level holds
- **THEN** the bar is full and marked as over the limit, and the numbers say by how much

### Requirement: Drop files onto the page
The user SHALL be able to drag a file onto the Read page's reading panel or the Create page's panel, with the same effect as choosing it.

#### Scenario: Dragging over the panel
- **WHEN** a file is dragged over the reading panel
- **THEN** the whole panel, both buttons included, shows that it can be dropped there

#### Scenario: Image dropped for reading
- **WHEN** an image of a code is dropped anywhere on the reading panel, including on the scan button
- **THEN** it is read as if it had been chosen

#### Scenario: Dragging over the Create panel
- **WHEN** a file is dragged over the Create page's panel
- **THEN** the whole panel shows that it can be dropped there

#### Scenario: File dropped for a code
- **WHEN** a file is dropped anywhere on the Create page's panel, whether text or a file was being entered
- **THEN** the file takes the text's place as the content for the code

#### Scenario: Unreadable file dropped
- **WHEN** a file that is not a PNG or JPEG is dropped on the reading panel
- **THEN** an error message is shown, and the browser does not open the file

## MODIFIED Requirements

### Requirement: Same width on every page
The header and the page's panels SHALL keep the same width and horizontal position when the user moves between pages.

#### Scenario: Switching pages
- **WHEN** the user moves from reading to creating or back, on a screen 1280 pixels wide
- **THEN** the header is where it was, and the panels are as wide as before with their left edge in the same place

### Requirement: Generate from a file
The Create page SHALL start ready for text, offer a button that chooses a file in its place, and turn one chosen file into a color QR code that carries its name.

#### Scenario: Generate from a file
- **WHEN** the user chooses a file and generates a code
- **THEN** the code is shown, and reading it gives back the file with its name

#### Scenario: File too large
- **WHEN** the file's stored size exceeds the capacity of the chosen level
- **THEN** an error states the limit and no code is offered for download

#### Scenario: Choosing a file
- **WHEN** the user chooses a file with the upload button
- **THEN** its name and size are shown in place of the text box

#### Scenario: Removing the file
- **WHEN** the user removes the chosen file
- **THEN** the text box returns with the text it had

### Requirement: Protect a code with a password
The Create page SHALL offer an optional checkbox that protects the code with a password, off at first, with a field whose text can be shown or hidden. The field SHALL appear beside the checkbox without moving anything below, and the explanation behind "?" SHALL say that a lost password cannot be recovered.

#### Scenario: Protected code
- **WHEN** the user ticks the checkbox, enters a password and generates a code
- **THEN** the code is encrypted with that password

#### Scenario: No password entered
- **WHEN** the checkbox is ticked and the password field is empty
- **THEN** an error asks for a password and no code is offered

#### Scenario: Room taken
- **WHEN** the checkbox is ticked
- **THEN** the stored size shown includes the room encryption takes

#### Scenario: Password changed
- **WHEN** the user changes the password or the checkbox after generating
- **THEN** the earlier code is no longer offered

#### Scenario: Ticking the box
- **WHEN** the user ticks the checkbox
- **THEN** the password field takes the place of the checkbox's text and what is below stays where it was

### Requirement: Measure password strength
While the user types a password for a new code, the UI SHALL rate its strength, taking account of common words and patterns, and SHALL warn about a weak one without refusing it. The rating SHALL show inside the field as a line colored from red for very weak to green for strong, with the rating in words where the screen has room.

#### Scenario: Common password
- **WHEN** the user types "Password1!"
- **THEN** it is rated weak and shown in red, and the advice on it is in the explanation behind "?"

#### Scenario: Long unusual phrase
- **WHEN** the user types a long phrase of unrelated words
- **THEN** it is rated strong and shown in green

#### Scenario: Phone
- **WHEN** a very weak or weak password is typed on a screen 390 pixels wide
- **THEN** the field's line and border are red, and the typed characters are not covered by words

#### Scenario: Weak password used
- **WHEN** the user generates a code with a weak password
- **THEN** the code is made
