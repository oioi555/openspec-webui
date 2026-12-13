# outline-panel Specification

## Purpose

Provide a right-side Outline Panel, shared by every main tab, that lists the open document's sections for in-page navigation and hosts view-specific related information.

## Requirements

### Requirement: Outline Panel lists the active tab's sections
The system SHALL render an Outline Panel on the right of the Main Viewer. Its upper part SHALL list the sections of the active main tab in document order, indenting each entry by its heading level. When the active tab supplies no entries, the panel SHALL show a one-line empty state instead of the list.

#### Scenario: Show the outline of the active tab
- **WHEN** the operator activates a tab whose document has sections
- **THEN** the Outline Panel lists those sections in document order
- **AND** a nested section is indented below its parent

#### Scenario: Follow tab switches
- **WHEN** the operator switches to another main tab
- **THEN** the Outline Panel replaces its entries with the sections of the newly active tab

#### Scenario: Document without sections
- **WHEN** the active tab's document has no sections
- **THEN** the Outline Panel shows an empty state line instead of an outline list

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

### Requirement: Outline entries scroll the Main Viewer
Choosing an outline entry SHALL scroll the Main Viewer so the matching section starts at the top of the visible content, without changing the active tab or the file shown in it.

#### Scenario: Jump to a section
- **WHEN** the operator clicks an outline entry
- **THEN** the Main Viewer scrolls to the matching section
- **AND** the active tab and its shown file stay the same

### Requirement: Outline highlights the section in view
The Outline Panel SHALL mark exactly one entry as current: the last section whose heading has scrolled to or above the top of the Main Viewer's visible content, or the first entry when none has. The mark SHALL update as the operator scrolls.

#### Scenario: Highlight follows scrolling
- **WHEN** the operator scrolls the Main Viewer past the start of a section
- **THEN** that section's outline entry becomes the current entry
- **AND** the previously current entry loses its mark

#### Scenario: Top of document
- **WHEN** the Main Viewer is scrolled to the top
- **THEN** the first outline entry is the current entry

### Requirement: Outline Panel can be collapsed and resized on desktop
In the desktop layout the operator SHALL be able to collapse and reopen the Outline Panel from a toggle control, and to resize it by dragging the divider between it and the Main Viewer. The panel's width and open state SHALL persist in the browser across reloads.

#### Scenario: Collapse and reopen
- **WHEN** the operator activates the Outline Panel toggle while the panel is open
- **THEN** the panel is removed from the layout and the Main Viewer widens
- **AND** activating the toggle again restores the panel at its previous width

#### Scenario: Persist panel state
- **WHEN** the operator resizes or collapses the panel and reloads the page
- **THEN** the panel returns with the same width and open state

### Requirement: Outline Panel opens as an overlay in the narrow layout
In the narrow layout the Outline Panel SHALL NOT occupy layout width. The same toggle control SHALL open the panel content as a temporary overlay from the right edge, and choosing an outline or related entry SHALL close the overlay.

#### Scenario: Open the overlay
- **WHEN** the viewport is in the narrow layout and the operator activates the Outline Panel toggle
- **THEN** the panel content slides in as an overlay from the right
- **AND** the Main Viewer keeps its full width beneath it

#### Scenario: Close after choosing an entry
- **WHEN** the operator chooses an outline entry in the overlay
- **THEN** the Main Viewer scrolls to that section
- **AND** the overlay closes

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
