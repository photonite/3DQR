# Spec Delta

## ADDED Requirements

### Requirement: Password encryption
The system SHALL encrypt a code's content and file name when a password is given, and SHALL return them only to a reader that has that password.

#### Scenario: Right password
- **WHEN** text or a file is encoded with a password and decoded with the same password
- **THEN** the same bytes are returned, and the same file name when it was a file

#### Scenario: No password
- **WHEN** an encrypted code is decoded without a password
- **THEN** it is reported as encrypted, and no content or file name is returned

#### Scenario: Wrong password
- **WHEN** an encrypted code is decoded with another password
- **THEN** it is reported that the password is wrong, and no content is returned

#### Scenario: Altered data
- **WHEN** the encrypted data or the options stored with it have been changed
- **THEN** no content is returned

#### Scenario: Same content twice
- **WHEN** the same content is encoded twice with the same password
- **THEN** the two codes hold different bytes

#### Scenario: Password typed another way
- **WHEN** a password with accented characters is entered on a device that composes them differently
- **THEN** it decodes the content

## MODIFIED Requirements

### Requirement: Exact round trip
The system SHALL decode an unmodified image it generated back to exactly the content that was encoded: the same bytes, and the same file name when it was a file. An encrypted image gives its content back only with its password.

#### Scenario: Short text
- **WHEN** the UTF-8 bytes of a short text, including non-Latin characters and emoji, are encoded and the image is decoded
- **THEN** the decoded bytes equal the input bytes

#### Scenario: Arbitrary binary data
- **WHEN** data containing all 256 byte values is encoded and decoded
- **THEN** the decoded bytes equal the input bytes

#### Scenario: Maximum capacity
- **WHEN** data that cannot be compressed, of exactly the maximum size for an error correction level, is encoded and decoded
- **THEN** the decoded bytes equal the input bytes

### Requirement: Capacity limit
The system SHALL accept content whose stored size is up to 8849 bytes at level L, 6983 at M, 4979 at Q and 3809 at H, and MUST reject larger or empty input with an error instead of producing an image. The stored size is that of the content and any file name, after compression when used, plus 44 bytes when encrypted.

#### Scenario: Input too large
- **WHEN** the stored size is one byte larger than the maximum for the chosen level
- **THEN** encoding fails with an error that states the maximum size

#### Scenario: Empty input
- **WHEN** the input is empty
- **THEN** encoding fails with an error
