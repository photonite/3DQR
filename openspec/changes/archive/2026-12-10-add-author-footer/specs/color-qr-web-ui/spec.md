# Spec Delta

## ADDED Requirements

### Requirement: Credit the author
Every page's footer SHALL say "Built by" with the author's name, and link to their GitHub and LinkedIn profiles. Following a link SHALL open the profile in a new tab, leaving the app as it was.

#### Scenario: On every page
- **WHEN** the user views any page
- **THEN** the footer shows "Built by", the author's name, and a GitHub icon and a LinkedIn icon that link to the profiles and are named for screen readers

#### Scenario: Following a link
- **WHEN** the user follows one of the links
- **THEN** the profile opens in a new tab, and the app's page keeps its content

#### Scenario: Narrow screen
- **WHEN** a page is viewed 320 pixels wide
- **THEN** the line is readable without sideways scrolling, and is not hidden behind the bottom bar
