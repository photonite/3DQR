# stego-test Specification

## Purpose
Offer a page to make locked codes with a hidden message, read them back with one password, and check that a secret cannot be told from a decoy, before any of it reaches the Create and Read pages.

## Requirements

### Requirement: Make a code with a hidden message
The app SHALL offer a page that takes public text, its password, a hidden text, its password and the size of space to keep, and shows a locked code made as the hidden message requires, with how many bytes are free for the hidden message. With no hidden text it MUST show a decoy.

#### Scenario: Secret
- **WHEN** the user gives all four and makes the code
- **THEN** a code is shown, with the room it has for the hidden message and how much of it the message uses

#### Scenario: Decoy
- **WHEN** the user gives no hidden text
- **THEN** a code of the same size is shown, and the page says that it holds nothing hidden

#### Scenario: Too much
- **WHEN** the hidden text is larger than the room
- **THEN** no code is made, and the message states the room

### Requirement: Read it back
The page SHALL read such a code from the camera or from a photo, with one password, and say which it was: the public content, the hidden message, a wrong password or a code that could not be read. It MUST NOT send the content, the passwords or any picture anywhere.

#### Scenario: Camera
- **WHEN** the user aims the camera at the code and gives a password
- **THEN** the page shows the content that password opens, or says "Wrong password"

#### Scenario: Photo
- **WHEN** the user gives a photo of the code
- **THEN** it is read in the same way

### Requirement: Show that a secret and a decoy match
The page SHALL compare the free space of a code with a hidden message with that of a decoy of the same size, and report that they look alike, with the figures it used.

#### Scenario: Comparison
- **WHEN** the user asks for the comparison
- **THEN** the page makes both, reports the same length, a spread of byte values and a count of values that do not differ in kind, and says whether they can be told apart
