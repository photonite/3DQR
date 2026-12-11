# Spec Delta

## ADDED Requirements

### Requirement: Leave an unreadable frame quickly
The scanner SHALL spend no more on a frame it cannot read than on one it can, so that the next frame is looked at without a noticeable wait.

#### Scenario: Blurred code
- **WHEN** a code of 121 squares per side is in view but too blurred to read
- **THEN** the scanner keeps taking new frames several times a second on the development computer

#### Scenario: Stop while reading
- **WHEN** the user stops the scan while unreadable frames are being tried
- **THEN** the scanner closes at once

### Requirement: Build a code from several frames
The scanner SHALL keep what it has read of a code from earlier frames and complete it from later ones. It MUST return content only when the whole passes its integrity check.

#### Scenario: Parts readable at different moments
- **WHEN** no single frame can be read whole, but every part of the code is readable in some frame
- **THEN** the content is shown

#### Scenario: Code changed
- **WHEN** another code takes its place while parts of the first are held
- **THEN** no mixture of the two is returned, and the new code is read
