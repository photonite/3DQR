# Spec Delta

## MODIFIED Requirements

### Requirement: Read an uploaded image
The UI SHALL decode a PNG or JPEG chosen by the user and show the recovered text. A photo SHALL be read without help when its markers are found. When they are not found or the reading fails, the UI SHALL show the photo and ask the user to mark the four corner markers.

#### Scenario: Valid code
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the original text is shown without any marking

#### Scenario: Photo
- **WHEN** the user uploads a photo of a code and its markers are found
- **THEN** the original text is shown without any marking, and the photo shows where the markers were found

#### Scenario: Manual marking
- **WHEN** the markers are not found and the user marks them
- **THEN** the original text is shown

#### Scenario: Marking again
- **WHEN** reading a marked photo fails or the user chooses to start over
- **THEN** the marks are cleared and can be placed again without uploading the photo again

#### Scenario: Unreadable image
- **WHEN** the user uploads a file that is not a PNG or JPEG
- **THEN** an error message is shown and no text from an earlier upload remains

#### Scenario: Data that is not text
- **WHEN** the decoded bytes are not valid UTF-8
- **THEN** the UI says the content is binary and states its size
