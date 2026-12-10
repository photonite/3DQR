# Spec Delta

## MODIFIED Requirements

### Requirement: Act on a scanned result
After a successful scan the UI SHALL show the result over the page and let the user copy text or download a file, scan again or close it.

#### Scenario: Copy
- **WHEN** the user copies a scanned text
- **THEN** the text is on the clipboard and the UI confirms it

#### Scenario: Scanned file
- **WHEN** the scanned code carries a file
- **THEN** its name and size are shown and it can be downloaded

#### Scenario: Close
- **WHEN** the user closes the result
- **THEN** the home page is shown without the result
