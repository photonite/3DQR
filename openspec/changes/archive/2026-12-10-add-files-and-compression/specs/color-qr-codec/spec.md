# Spec Delta

## ADDED Requirements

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
The system MUST NOT encode, or return from decoding, content that is larger than 10,000,000 bytes before compression.

#### Scenario: Too large to pack
- **WHEN** content of more than 10,000,000 bytes is given
- **THEN** it is rejected with an error that states the limit

#### Scenario: Expanding too far
- **WHEN** a code's compressed content would expand beyond the limit
- **THEN** decoding fails and no data is returned

### Requirement: Earlier 8-color codes
The system SHALL still decode codes of format version 2, from their image or a photo of them.

#### Scenario: Version 2 image
- **WHEN** an image made before this format is decoded
- **THEN** the original bytes are returned

## MODIFIED Requirements

### Requirement: Exact round trip
The system SHALL decode an unmodified image it generated back to exactly the content that was encoded: the same bytes, and the same file name when it was a file.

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
The system SHALL accept content whose stored size is up to 8849 bytes at level L, 6983 at M, 4979 at Q and 3809 at H, and MUST reject larger or empty input with an error instead of producing an image. The stored size is that of the content and any file name, after compression when used.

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
