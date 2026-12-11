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
For each run the page SHALL report the picture size the camera gave, and the typical time to grab a frame, to find the markers and to read, separately for frames that succeeded and frames that did not.

#### Scenario: Slow step
- **WHEN** a run has ended
- **THEN** the report names each step with its time

### Requirement: Hand over the results
The page SHALL let the user copy the report as text, and MUST NOT send the report, the camera picture or the code's content anywhere.

#### Scenario: Copy
- **WHEN** the user copies the report
- **THEN** the clipboard holds the settings and numbers of every run, and no content of any code

### Requirement: Show test codes
The page SHALL show codes of 53, 85, 121 and 169 squares per side, to be read from another device.

#### Scenario: Choosing a size
- **WHEN** the user picks a number of squares
- **THEN** a code of that many squares per side is shown
