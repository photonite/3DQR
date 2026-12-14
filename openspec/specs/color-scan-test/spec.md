# color-scan-test Specification

## Purpose

Measures on the device in hand how fast and how reliably color codes are read from its camera, so that choices about scanning rest on that device's numbers.

## Requirements

### Requirement: Measure live reading
The app SHALL offer a page that reads camera frames with a chosen reader, a chosen size asked of the camera and a chosen reduction, without stopping at the first success, until the user ends the run.

#### Scenario: A run
- **WHEN** the user picks a reader and a size, starts, aims at a code and stops
- **THEN** the page shows how many frames were read, how many succeeded, and the time to the first success

#### Scenario: Same code, other settings
- **WHEN** the user runs again with another reader or size
- **THEN** both runs are listed for comparison

### Requirement: Show where the time goes
For each run the page SHALL report the picture size the camera gave, and the typical time to grab a frame, to find the code and to read, separately for frames that succeeded and frames that did not.

#### Scenario: Slow step
- **WHEN** a run has ended
- **THEN** the report names each step with its time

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

### Requirement: Show test codes
The page SHALL show codes of 53, 85, 121 and 169 squares per side, to be read from another device.

#### Scenario: Choosing a size
- **WHEN** the user picks a number of squares
- **THEN** a code of that many squares per side is shown

### Requirement: Keep every run for later
Each stored run SHALL hold the time it was made, the device and browser, the settings of the run, its summary and the numbers of every frame, and MUST NOT hold the content of any code or any picture.

#### Scenario: A stored run
- **WHEN** a run has been stored
- **THEN** its entry shows the settings and the summary, and one entry per frame with its times and whether the code was located and read

#### Scenario: Several runs
- **WHEN** several runs are stored over several days
- **THEN** each is a separate entry and none replaces another
