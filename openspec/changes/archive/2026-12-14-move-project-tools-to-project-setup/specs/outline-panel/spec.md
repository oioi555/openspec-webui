## MODIFIED Requirements

### Requirement: Dashboard Project Setup summarizes the active project
The Dashboard's Project Setup section SHALL show, for the active project, whether its OpenSpec skills are machine-shared or project-specific and match the CLI, the detected tool integrations, and the Store relationship when the project has one. Choosing a row SHALL open the place to act on it in Project Setup: its Skills & Tools section for skills and tools, and its Store section for the Store relationship.

#### Scenario: Skills row for a project using shared skills
- **GIVEN** the active project holds no OpenSpec skills of its own and the shared skills match the OpenSpec CLI
- **WHEN** the operator views Project Setup
- **THEN** the skills row says that the skills are machine-shared and shows their version
- **AND** choosing the row opens Project Setup at its Skills & Tools section

#### Scenario: Skills row for a project with its own outdated skills
- **GIVEN** the active project holds its own OpenSpec skills and `openspec update` would change them
- **WHEN** the operator views Project Setup
- **THEN** the skills row says that the skills are project-specific and need an update to the CLI's version

#### Scenario: Outdated shared skills
- **GIVEN** the shared skills are older than the OpenSpec CLI
- **WHEN** the operator views Project Setup of a project that uses them
- **THEN** the skills row says that the machine-shared skills need an update to the CLI's version

#### Scenario: Information shown elsewhere is not repeated
- **WHEN** the operator views Project Setup
- **THEN** it shows no validation row, because the Dashboard has a Validation card
- **AND** it shows no WebUI or OpenSpec CLI update row, because those are not specific to the project

#### Scenario: Tools row lists detected tools
- **GIVEN** two tool integrations are detected in the active project
- **WHEN** the operator views Project Setup
- **THEN** the tools row names both tools
- **AND** choosing the row opens Project Setup at its Skills & Tools section

#### Scenario: Store row appears only with a relationship
- **WHEN** the active project is a Store root, points to a Store, or references Stores
- **THEN** Project Setup shows a Store row describing that relationship
- **AND** choosing the row opens Project Setup at its Store section
- **AND** a project without a Store relationship shows no Store row

#### Scenario: Unknown status stays visible
- **WHEN** a status has not been determined yet
- **THEN** its row says that it is not known yet instead of disappearing

### Requirement: Project Setup tab supplies its outline
The Project Setup tab SHALL supply one outline entry per shown section in display order. Parse errors, raw config, and a legacy `project.md` SHALL be listed below the planning context entry; each config item shown as a card of its own (AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions) SHALL be a top-level entry after it.

#### Scenario: Project Setup planning context subsections
- **WHEN** the operator activates Project Setup and its planning context shows AI Context, Artifact Rules, and Workflow Schema but no parse errors
- **THEN** the outline lists those three as top-level entries after the planning context entry
- **AND** does not list a parse errors entry

#### Scenario: Project Setup Store entry
- **GIVEN** the active project declares a `store:` pointer
- **WHEN** the operator activates Project Setup
- **THEN** the outline lists a Store entry before the planning context entry

#### Scenario: Project Setup outline follows the setup flow
- **GIVEN** the active project has detected tools and declares a `store:` pointer
- **WHEN** the operator activates Project Setup
- **THEN** the outline lists Skills & Tools, then Store, then the planning context entry
