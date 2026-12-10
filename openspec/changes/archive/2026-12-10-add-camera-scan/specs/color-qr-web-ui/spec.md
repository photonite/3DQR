# Spec Delta

## ADDED Requirements

### Requirement: Responsive while reading
The UI SHALL remain usable while it reads a photo or camera picture.

#### Scenario: Failing photo
- **WHEN** a photo takes several seconds to fail
- **THEN** the page keeps responding to input during that time

#### Scenario: Another file chosen
- **WHEN** the user chooses another file while one is being read
- **THEN** only the result for the new file is shown

## MODIFIED Requirements

### Requirement: Local processing
The UI SHALL encode and decode in the browser and MUST NOT send entered text, uploaded images or camera pictures over the network.

#### Scenario: No network use
- **WHEN** the loaded app generates and reads a code
- **THEN** no request carries the data, and no request goes to a third-party host

#### Scenario: Camera scan
- **WHEN** the loaded app scans a code with the camera
- **THEN** no request carries any part of the picture or the data
