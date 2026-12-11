# color-qr-codec Specification

## Purpose

Stores data in an 8-color QR code image and recovers it exactly, so that more data fits than in a black and white QR code of the same size.

## Requirements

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

### Requirement: Selectable error correction
The system SHALL support the QR error correction levels L, M, Q and H, using M when none is chosen.

#### Scenario: Default level
- **WHEN** data is encoded without choosing a level
- **THEN** the code uses level M

#### Scenario: Chosen level
- **WHEN** data is encoded at any of the four levels and the image is decoded
- **THEN** the decoded bytes equal the input bytes without the decoder being told the level

### Requirement: Capacity limit
The system SHALL accept content whose stored size is up to 8849 bytes at level L, 6983 at M, 4979 at Q and 3809 at H, and MUST reject larger or empty input with an error instead of producing an image. The stored size is that of the content and any file name, after compression when used, plus 44 bytes when encrypted.

#### Scenario: Input too large
- **WHEN** the stored size is one byte larger than the maximum for the chosen level
- **THEN** encoding fails with an error that states the maximum size

#### Scenario: Empty input
- **WHEN** the input is empty
- **THEN** encoding fails with an error

### Requirement: Invalid images are rejected
The system MUST report an error, and MUST NOT return data, when an image is not a readable color QR code of a supported format version, its data fails the integrity check, or its content cannot be unpacked.

#### Scenario: Ordinary black and white QR code
- **WHEN** a standard black and white QR code image is decoded
- **THEN** decoding fails with a "not a color QR code" error

#### Scenario: Unrelated image
- **WHEN** an image containing no QR code is decoded
- **THEN** decoding fails with an error

#### Scenario: Corrupted data
- **WHEN** the recovered data does not match its stored checksum
- **THEN** decoding fails and no data is returned

#### Scenario: Newer format
- **WHEN** a code uses a format version or option that this system does not know
- **THEN** decoding fails with an "unsupported version" error

### Requirement: 8-color format
The system SHALL render a code as a square module grid using only white, yellow, cyan, lime, magenta, red, blue and black, where each color stands for one 3-bit value.

#### Scenario: Only table colors are used
- **WHEN** any data is encoded
- **THEN** every pixel of the image is exactly one of the 8 colors

#### Scenario: Finder patterns stay black and white
- **WHEN** any data is encoded
- **THEN** the three finder patterns are pure black and white

### Requirement: Reference strip and corner markers
Every generated image SHALL carry a strip of all 8 colors on a white background, apart from the module grid, at the same position relative to the grid for every code size, as wide as the grid. A generated image MUST NOT carry corner markers: the code is found by the finder patterns of its own layers. The white around the strip and the grid SHALL be equally wide on all four sides and no wider than the QR quiet zone. Every square SHALL be drawn a whole number of pixels wide.

#### Scenario: Layout
- **WHEN** data of any size is encoded
- **THEN** the strip appears at the same position relative to the grid, with white between it and the grid, and the grid has no corner markers around it

#### Scenario: Share of the image
- **WHEN** a code of 121 squares per side is encoded
- **THEN** the grid takes at least 90% of the image's width

#### Scenario: Even squares
- **WHEN** a code is encoded
- **THEN** every line of its finder patterns is equally wide, in whole pixels

#### Scenario: Strip width
- **WHEN** a code is encoded
- **THEN** the strip starts and ends at the grid's left and right edges

### Requirement: Earlier 16-color images
The system SHALL still decode unmodified images of the 16-color format version 1.

#### Scenario: Version 1 image
- **WHEN** a 16-color image made before this format is decoded
- **THEN** the original bytes are returned

### Requirement: Compression
The system SHALL compress content when that makes it smaller and store it unchanged otherwise, and decoding SHALL return the original bytes either way.

#### Scenario: Compressible content
- **WHEN** a long, repetitive text is encoded
- **THEN** it takes less room than its original size and decodes to the same bytes

#### Scenario: Content that does not shrink
- **WHEN** random bytes or a very short text are encoded
- **THEN** they take no more room than their original size and decode to the same bytes

#### Scenario: Larger than the capacity before compression
- **WHEN** content larger than the capacity compresses to within it
- **THEN** it is encoded and decodes to the same bytes

### Requirement: Files
The system SHALL store a file's name with its content, and decoding SHALL return both and say that it is a file.

#### Scenario: File
- **WHEN** a file with a non-Latin name is encoded and the image is decoded
- **THEN** the name and the bytes equal those of the file

#### Scenario: Text
- **WHEN** text that is not a file is encoded and decoded
- **THEN** no file name is returned

#### Scenario: Unsafe or long name
- **WHEN** a name holds path separators or control characters, or is longer than 255 bytes
- **THEN** the returned name has none of those characters, fits in 255 bytes and keeps its extension

### Requirement: Size of original content
The system MUST NOT encode, or return from decoding, content that is larger than 10,000 bytes before compression.

#### Scenario: Too large to pack
- **WHEN** content of more than 10,000 bytes is given
- **THEN** it is rejected with an error that states the limit

#### Scenario: Expanding too far
- **WHEN** a code's compressed content would expand beyond the limit
- **THEN** decoding fails and no data is returned

### Requirement: Earlier 8-color codes
The system SHALL still decode codes of format versions 2 and 3, which have four corner markers, from their image or a photo of them.

#### Scenario: Version 2 image
- **WHEN** an image made before this format is decoded
- **THEN** the original bytes are returned

#### Scenario: Version 3 image
- **WHEN** an image of a code with corner markers made before this layout is decoded
- **THEN** the original bytes are returned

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
