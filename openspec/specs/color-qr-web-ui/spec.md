# color-qr-web-ui Specification

## Purpose

Lets a person generate color QR code images from text or files and read them back in a web browser, without sending their data anywhere.

## Requirements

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

### Requirement: Read an uploaded image without marking
The UI SHALL decode a PNG or JPEG chosen by the user and show the recovered content. A photo SHALL be read without help. When the reading fails, the UI SHALL show the photo and an error that suggests a sharper photo, and MUST NOT ask the user to mark corners.

#### Scenario: Valid code
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the original content is shown

#### Scenario: Photo
- **WHEN** the user uploads a photo of a code
- **THEN** the original content is shown without any marking

#### Scenario: Photo that cannot be read
- **WHEN** the user uploads a photo that cannot be read
- **THEN** the photo is shown with an error, and no marking is asked for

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

### Requirement: Show the whole uploaded image
The UI SHALL show the image the user uploaded, whole, no wider than its space and no taller than the window.

#### Scenario: Generated PNG
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the image is shown together with its content

#### Scenario: Large photo
- **WHEN** the user uploads a photo larger than the window
- **THEN** the whole photo is visible without scrolling it sideways, and it is no taller than the window

#### Scenario: Another file
- **WHEN** the user uploads another file
- **THEN** the earlier image and result are replaced

### Requirement: Same width on every page
The header and the page's panels SHALL keep the same width and horizontal position when the user moves between pages.

#### Scenario: Switching pages
- **WHEN** the user moves from reading to creating or back, on a screen 1280 pixels wide
- **THEN** the header is where it was, and the panels are as wide as before with their left edge in the same place

### Requirement: Result beside the image
On a wide screen the UI SHALL show the result of an uploaded image beside it, and on a narrow screen below it.

#### Scenario: Wide screen
- **WHEN** an image is read on a screen 1280 pixels wide
- **THEN** the content is shown to the side of the image

#### Scenario: Narrow screen
- **WHEN** an image is read on a screen 390 pixels wide
- **THEN** the content is shown below the image, without sideways scrolling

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
- **THEN** the stored size shown includes the room encryption takes, the room the fill of the code needs, and the hidden message if there is one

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

### Requirement: Read a protected code
The Read page SHALL offer a checkbox to enter a password, used for camera scans and uploads. An encrypted code read without the right password SHALL show only that it is encrypted, with a field to unlock it without reading it again.

#### Scenario: Password entered first
- **WHEN** the user enters the right password and then reads an encrypted code
- **THEN** its content is shown as for any other code

#### Scenario: No password
- **WHEN** an encrypted code is read without a password
- **THEN** the result says "This code is encrypted", and shows no content, file name or scrambled data

#### Scenario: Unlock afterwards
- **WHEN** the user enters the right password in that result
- **THEN** the content is shown in its place

#### Scenario: Wrong password
- **WHEN** a password that is not the code's is used
- **THEN** the result says that the password is wrong and lets the user try again

### Requirement: Keep passwords private
The system MUST NOT store a password or send it over the network, and SHALL forget it when the page is left or reloaded.

#### Scenario: Reload
- **WHEN** the page is reloaded after a password was entered
- **THEN** no password is filled in

### Requirement: Encryption needs a secure address
Where the browser cannot encrypt, the UI SHALL say that passwords need a secure address, and unprotected codes SHALL work as before.

#### Scenario: Plain HTTP from another device
- **WHEN** the app is opened over plain HTTP from another device and a password is wanted
- **THEN** a message says that passwords need HTTPS

### Requirement: Credit the author
Every page's footer SHALL say "Built by" with the author's name, and link to their GitHub and LinkedIn profiles. Following a link SHALL open the profile in a new tab, leaving the app as it was.

#### Scenario: On every page
- **WHEN** the user views any page
- **THEN** the footer shows "Built by", the author's name, and a GitHub icon and a LinkedIn icon that link to the profiles and are named for screen readers

#### Scenario: Following a link
- **WHEN** the user follows one of the links
- **THEN** the profile opens in a new tab, and the app's page keeps its content

#### Scenario: Narrow screen
- **WHEN** a page is viewed 320 pixels wide
- **THEN** the line is readable without sideways scrolling, and is not hidden behind the bottom bar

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

### Requirement: Hide a message in a protected code
When a password protects the code and the content is a single code, the Create page SHALL offer to hide a message in it, with a field for the message and a field for its own password, whose explanation says what is and is not hidden. The two passwords MUST differ, and an animation MUST NOT offer it.

#### Scenario: Hidden message
- **WHEN** the user hides a message with its password and generates a code
- **THEN** a code is made that shows the public content with the first password and the message with the second

#### Scenario: Same password
- **WHEN** the two passwords are the same
- **THEN** an error says that they must differ and no code is offered

#### Scenario: No second password
- **WHEN** a message is given and its password is empty
- **THEN** an error asks for the password and no code is offered

#### Scenario: Message too large
- **WHEN** the message and the content together are more than the code holds
- **THEN** the size shown states how many are too many and no code is offered

#### Scenario: Animation
- **WHEN** the content is made into an animation
- **THEN** no option to hide a message is offered
