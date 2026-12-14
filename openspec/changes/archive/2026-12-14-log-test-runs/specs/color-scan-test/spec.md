## MODIFIED Requirements

### Requirement: Hand over the results
The page SHALL let the user copy the report as text. In development only, it SHALL also send each finished run to the server the page came from, to be stored. It MUST NOT send the camera picture or the content of any code, MUST NOT send anything to any other address, and MUST NOT send anything from a production build.

#### Scenario: Copy
- **WHEN** the user copies the report
- **THEN** the clipboard holds the settings and numbers of every run, and no content of any code

#### Scenario: Run logged
- **WHEN** a run ends while the development server is running
- **THEN** the run is stored without the user doing anything, and the page says so

#### Scenario: Production build
- **WHEN** the page is served by a production build
- **THEN** nothing is sent and the page does not mention logging

#### Scenario: Server does not take it
- **WHEN** the server cannot store a run
- **THEN** the page says that the run was not stored, and copying the report still works

## ADDED Requirements

### Requirement: Keep every run for later
Each stored run SHALL hold the time it was made, the device and browser, the settings of the run, its summary and the numbers of every frame, and MUST NOT hold the content of any code or any picture.

#### Scenario: A stored run
- **WHEN** a run has been stored
- **THEN** its entry shows the settings and the summary, and one entry per frame with its times and whether the code was located and read

#### Scenario: Several runs
- **WHEN** several runs are stored over several days
- **THEN** each is a separate entry and none replaces another
