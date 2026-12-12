## MODIFIED Requirements

### Requirement: Each main tab supplies its own outline entries
The Spec tab SHALL supply the headings of the rendered `spec.md` down to requirement level. The Change tab SHALL supply the headings of the file it currently shows; for the spec delta list it SHALL supply one entry per capability with that delta's requirement headings below it. The Dashboard tab SHALL supply one entry per dashboard card. The Settings tab SHALL supply one entry per Settings section.

#### Scenario: Spec outline goes to requirement level
- **WHEN** the operator opens a spec with a Purpose and several requirements
- **THEN** the outline lists Purpose, Requirements, and each requirement name below Requirements
- **AND** scenario headings are not listed

#### Scenario: Change outline follows the shown file
- **WHEN** the operator switches the Change tab from proposal to design
- **THEN** the outline lists the headings of the design file

#### Scenario: Change spec delta outline groups by capability
- **WHEN** the Change tab shows its spec deltas for two capabilities that use the same requirement heading text
- **THEN** the outline lists each capability with its own requirement entries
- **AND** choosing either entry scrolls to the heading inside that capability's delta

#### Scenario: Dashboard and Settings outlines
- **WHEN** the operator activates the Dashboard or Settings tab
- **THEN** the outline lists that tab's cards or sections in display order

#### Scenario: Dashboard planning context subsections
- **WHEN** the operator activates the Dashboard
- **THEN** the outline lists no planning context entry and no planning context subsection

### Requirement: Outline Panel shows a related section for the active tab
Below the outline, the panel SHALL show the related sections supplied by the active tab when the tab has any: the History list for a Spec tab and the Affected Specs list for a Change tab, as defined by `spec-change-relations`, and Git, as defined by `git-status`, followed by Project Setup for the Dashboard tab. The Settings tab and the Project Setup tab SHALL show no related section.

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

#### Scenario: Project Setup tab shows outline only
- **WHEN** the operator activates the Project Setup tab
- **THEN** the Outline Panel shows no related section

#### Scenario: Dashboard shows Git above Project Setup
- **GIVEN** the active project is in a Git repository
- **WHEN** the operator activates the Dashboard tab
- **THEN** the Outline Panel shows the outline, Git, and Project Setup in that order
- **AND** each can be collapsed on its own

### Requirement: Dashboard Project Setup summarizes the active project
The Dashboard's Project Setup section SHALL show, for the active project, whether its OpenSpec skills are shared or its own and match the CLI, the detected tool integrations, and the Store relationship when the project has one. Choosing a row SHALL open the place to act on it: the Settings Versions section for skills, the Settings Tools section for tools, and the Project Setup Store section for the Store relationship.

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
- **AND** choosing the row opens Project Setup at its Store section
- **AND** a project without a Store relationship shows no Store row

#### Scenario: Unknown status stays visible
- **WHEN** a status has not been determined yet
- **THEN** its row says that it is not known yet instead of disappearing

## ADDED Requirements

### Requirement: Project Setup tab supplies its outline
The Project Setup tab SHALL supply one outline entry per shown section in display order, with the shown subsections of the planning context listed below the planning context entry.

#### Scenario: Project Setup planning context subsections
- **WHEN** the operator activates Project Setup and its planning context shows AI Context, Artifact Rules, and Workflow Schema but no parse errors
- **THEN** the outline lists those three subsections below the planning context entry
- **AND** does not list a parse errors entry

#### Scenario: Project Setup Store entry
- **GIVEN** the active project declares a `store:` pointer
- **WHEN** the operator activates Project Setup
- **THEN** the outline lists a Store entry before the planning context entry
