# Spec Delta

## ADDED Requirements

### Requirement: Outline Panel shows a related section for the active tab
Below the outline, the panel SHALL show a related section supplied by the active tab when the tab has one: the History list for a Spec tab and the Affected Specs list for a Change tab, as defined by `spec-change-relations`, and Project Setup for the Dashboard tab. The Settings tab SHALL show no related section.

#### Scenario: Spec tab shows History
- **WHEN** the operator activates a Spec tab
- **THEN** the Outline Panel shows the History section below the outline

#### Scenario: Change tab shows Affected Specs
- **WHEN** the operator activates a Change tab
- **THEN** the Outline Panel shows the Affected Specs section below the outline

#### Scenario: Dashboard shows Project Setup
- **WHEN** the operator activates the Dashboard tab
- **THEN** the Outline Panel shows the Project Setup section below the outline
- **AND** no project list is shown there

#### Scenario: Settings shows outline only
- **WHEN** the operator activates the Settings tab
- **THEN** the Outline Panel shows no related section

### Requirement: Dashboard Project Setup summarizes the active project
The Dashboard's Project Setup section SHALL show, for the active project, whether its OpenSpec skills are shared or its own and match the CLI, the detected tool integrations, and the Store relationship when the project has one. Choosing a row SHALL open the place to act on it: the Settings Versions section for skills, and the Settings Tools section for tools.

#### Scenario: Skills row for a project using shared skills
- **GIVEN** the active project holds no OpenSpec skills of its own and the shared skills match the OpenSpec CLI
- **WHEN** the operator views Project Setup
- **THEN** the skills row says that the skills are shared and shows their version
- **AND** choosing the row opens the Settings Versions section

#### Scenario: Skills row for a project with its own outdated skills
- **GIVEN** the active project holds its own OpenSpec skills and `openspec update` would change them
- **WHEN** the operator views Project Setup
- **THEN** the skills row says that the skills are specific to the project and need an update to the CLI's version

#### Scenario: Outdated shared skills
- **GIVEN** the shared skills are older than the OpenSpec CLI
- **WHEN** the operator views Project Setup of a project that uses them
- **THEN** the skills row says that the shared skills need an update to the CLI's version

#### Scenario: Information shown elsewhere is not repeated
- **WHEN** the operator views Project Setup
- **THEN** it shows no validation row, because the Dashboard has a Validation card
- **AND** it shows no WebUI or OpenSpec CLI update row, because those are not specific to the project

#### Scenario: Tools row lists detected tools
- **GIVEN** two tool integrations are detected in the active project
- **WHEN** the operator views Project Setup
- **THEN** the tools row names both tools
- **AND** choosing the row opens the Settings Tools section

#### Scenario: Store row appears only with a relationship
- **WHEN** the active project is a Store root, points to a Store, or references Stores
- **THEN** Project Setup shows a Store row describing that relationship
- **AND** a project without a Store relationship shows no Store row

#### Scenario: Unknown status stays visible
- **WHEN** a status has not been determined yet
- **THEN** its row says that it is not known yet instead of disappearing

## REMOVED Requirements

### Requirement: Outline Panel hosts a view-specific related section
**Reason**: The Dashboard's related section changes from the Projects list to Project Setup, which renames one of the requirement's scenarios.
**Migration**: See "Outline Panel shows a related section for the active tab".

### Requirement: Dashboard Projects list switches projects in one step
**Reason**: Project switching moves to the Projects panel in the Explorer Pane, and the Dashboard's related section becomes Project Setup.
**Migration**: Switch projects from the Projects panel (Projects icon in the Activity Bar or the current-project header).
