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
The Spec tab SHALL supply the headings of the rendered `spec.md` down to requirement level. The Change tab SHALL supply the headings of the file it currently shows; for the spec delta list it SHALL supply one entry per capability with that delta's requirement headings below it. The Dashboard tab SHALL supply one entry per dashboard card, with the shown subsections of the planning context card below it. The Settings tab SHALL supply one entry per Settings section.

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
- **WHEN** the operator activates the Dashboard and the planning context card shows AI Context, Artifact Rules, and Workflow Schema but no parse errors
- **THEN** the outline lists those three subsections below the planning context entry
- **AND** does not list a parse errors entry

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

### Requirement: Outline Panel hosts a view-specific related section
Below the outline, the panel SHALL show a related section supplied by the active tab when the tab has one: the History list for a Spec tab and the Affected Specs list for a Change tab, as defined by `spec-change-relations`, and the Projects list for the Dashboard tab. The Settings tab SHALL show no related section.

#### Scenario: Spec tab shows History
- **WHEN** the operator activates a Spec tab
- **THEN** the Outline Panel shows the History section below the outline

#### Scenario: Dashboard shows Projects
- **WHEN** the operator activates the Dashboard tab
- **THEN** the Outline Panel shows the Projects section below the outline

#### Scenario: Settings shows outline only
- **WHEN** the operator activates the Settings tab
- **THEN** the Outline Panel shows no related section

### Requirement: Dashboard Projects list switches projects in one step
The Dashboard's Projects section SHALL list every registered project, most recently opened first, showing each project's label and path and marking the active project. Choosing a project other than the active one SHALL make it the active project immediately, as the project selector does. Choosing the active project SHALL do nothing. Adding, removing, and store details SHALL stay in the project selector.

#### Scenario: Switch from the Dashboard
- **GIVEN** two projects are registered and the first is active
- **WHEN** the operator chooses the second project in the Projects section
- **THEN** the second project becomes the active project without a confirmation step

#### Scenario: Active project is marked
- **WHEN** the operator views the Projects section
- **THEN** the active project is marked as current
- **AND** choosing it leaves the active project unchanged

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
