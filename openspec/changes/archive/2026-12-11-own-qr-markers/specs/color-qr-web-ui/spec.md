## ADDED Requirements

### Requirement: Read an uploaded image without marking
The UI SHALL decode a PNG or JPEG chosen by the user and show the recovered content. A photo SHALL be read without help. When the reading fails, the UI SHALL show the photo and an error that suggests a sharper photo, and MUST NOT ask the user to mark corners.

#### Scenario: Valid code
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the original content is shown

#### Scenario: Photo
- **WHEN** the user uploads a photo of a code
- **THEN** the original content is shown without any marking

#### Scenario: Photo that cannot be read
- **WHEN** the user uploads a photo that cannot be read
- **THEN** the photo is shown with an error, and no marking is asked for

#### Scenario: Unreadable image
- **WHEN** the user uploads a file that is not a PNG or JPEG
- **THEN** an error message is shown and no content from an earlier upload remains

#### Scenario: Data that is not text
- **WHEN** the decoded bytes are not a file and not valid UTF-8
- **THEN** the UI says the content is binary, states its size and offers to download it

### Requirement: Show the whole uploaded image
The UI SHALL show the image the user uploaded, whole, no wider than its space and no taller than the window.

#### Scenario: Generated PNG
- **WHEN** the user uploads a PNG produced by the generator
- **THEN** the image is shown together with its content

#### Scenario: Large photo
- **WHEN** the user uploads a photo larger than the window
- **THEN** the whole photo is visible without scrolling it sideways, and it is no taller than the window

#### Scenario: Another file
- **WHEN** the user uploads another file
- **THEN** the earlier image and result are replaced

## REMOVED Requirements

### Requirement: Read an uploaded image
**Reason**: Its scenarios about marking corners no longer apply, so the requirement is replaced by "Read an uploaded image without marking".

### Requirement: Show the uploaded image
**Reason**: Its scenarios about marking corners no longer apply, so the requirement is replaced by "Show the whole uploaded image".
