# Spec Delta

## MODIFIED Requirements

### Requirement: Fill the free space of a locked code
Every locked code the app makes SHALL have all of its free space filled, to the last byte its size allows, with a hidden message and random bytes, whether or not it holds a hidden message. The public content MUST be read the same as in any locked code. An animation of codes is not filled.

#### Scenario: With a hidden message
- **WHEN** a locked code is made with a hidden message
- **THEN** the code is full, and the public content reads as before

#### Scenario: Without one
- **WHEN** a locked code is made with no hidden message
- **THEN** the code is full of random bytes, and the public content reads as before

#### Scenario: No password
- **WHEN** a code has no password
- **THEN** it is made as before, with nothing in its free space

#### Scenario: Animation
- **WHEN** content is made into an animation of codes
- **THEN** no code of it is filled, and no hidden message can be given

## ADDED Requirements

### Requirement: Read a hidden message where codes are read
The Read page, the camera scan and the form that unlocks a code read with one password SHALL open whichever message it fits, the public content or the hidden message, and MUST say only "Wrong password" when it fits neither.

#### Scenario: Upload
- **WHEN** a protected code is uploaded and the second password is given
- **THEN** the hidden message is shown

#### Scenario: Camera
- **WHEN** a protected code is scanned and the second password is given
- **THEN** the hidden message is shown, as text or as a file

#### Scenario: Unlock form
- **WHEN** a protected code was read without a password and the user enters the second password in its form
- **THEN** the hidden message is shown

#### Scenario: Neither
- **WHEN** the password fits neither, whether or not the code holds a hidden message
- **THEN** the answer is "Wrong password"
