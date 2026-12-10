# Spec Delta

## ADDED Requirements

### Requirement: Scan a protected code
An encrypted code SHALL stop the scan like any other code. With the right password entered before scanning, its content SHALL be treated as that of an unprotected code, including preview over the code.

#### Scenario: Without a password
- **WHEN** an encrypted code is scanned with no password or a wrong one
- **THEN** the camera is released and the result over the page says that the code is encrypted, or that the password is wrong, with a field to unlock it

#### Scenario: Protected picture
- **WHEN** "Detect images" is on, the password was entered, and an encrypted code holding an image is scanned
- **THEN** the image is previewed over the code

#### Scenario: Unlocked in the result
- **WHEN** an encrypted code holding an image is unlocked in the result
- **THEN** the picture is shown in the result, and scanning does not restart

#### Scenario: Replaced by a code with another password
- **WHEN** a previewed code is replaced by one the entered password does not open
- **THEN** the result for the new code is shown
