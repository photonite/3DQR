# Spec Delta

## ADDED Requirements

### Requirement: Protect a code with a password
The Create page SHALL offer an optional checkbox that protects the code with a password, off at first, with a field whose text can be shown or hidden, and SHALL say that a lost password cannot be recovered.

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

### Requirement: Measure password strength
While the user types a password for a new code, the UI SHALL rate its strength, taking account of common words and patterns, and SHALL warn about a weak one without refusing it.

#### Scenario: Common password
- **WHEN** the user types "Password1!"
- **THEN** it is rated weak and a warning is shown

#### Scenario: Long unusual phrase
- **WHEN** the user types a long phrase of unrelated words
- **THEN** it is rated strong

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
