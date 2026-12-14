# color-qr-hidden Specification

## Purpose
Carry a second, separately locked message in the free space of a password-locked code, so that a code with a hidden message cannot be told from a locked code with none.

## Requirements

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

### Requirement: A hidden message has its own password
The hidden message SHALL be locked with a second password that MUST differ from the first, and the code MUST NOT hold any mark, length or header that tells whether a hidden message is there.

#### Scenario: Same password
- **WHEN** the two passwords are the same
- **THEN** the code is refused, with a message that they must differ

#### Scenario: Nothing to see
- **WHEN** the free space of a code with a hidden message and that of a code without one are compared
- **THEN** both are bytes that look random, and no test of the bytes tells them apart

### Requirement: One password opens either
The reading of a locked code SHALL take one password, try it on the public content, and when it does not open, try it on the hidden message, and show whichever it opens. When neither opens, the answer MUST be the same "Wrong password" for a code with a hidden message and for one without.

#### Scenario: First password
- **WHEN** the password of the public content is given
- **THEN** the public content is shown

#### Scenario: Second password
- **WHEN** the password of the hidden message is given
- **THEN** the hidden message is shown, as text or as a file

#### Scenario: Another password
- **WHEN** a password opens neither
- **THEN** the answer is "Wrong password", whether or not the code holds a hidden message

#### Scenario: Same time
- **WHEN** a password opens neither
- **THEN** the second attempt is made even if the code holds no hidden message, so that the time taken does not tell

### Requirement: A damaged read is not a wrong password
A code that cannot be read, or whose layers do not agree, SHALL be reported as unreadable and not as a wrong password, for the hidden message as for the public content.

#### Scenario: Unreadable
- **WHEN** the layers of the code cannot all be read
- **THEN** the page says that the code could not be read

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
