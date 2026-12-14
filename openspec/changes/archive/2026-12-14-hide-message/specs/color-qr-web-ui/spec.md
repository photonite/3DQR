# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
