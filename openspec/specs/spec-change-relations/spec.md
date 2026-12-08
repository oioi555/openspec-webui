# spec-change-relations Specification

## Purpose

Relate capabilities and changes through their spec deltas, so operators can see which changes shaped or will shape a spec and which specs a change touches.

## Requirements

### Requirement: Spec History lists the changes that touch a capability
For a capability, the system SHALL list every active and archived change that has a spec delta for exactly that capability path. Active changes SHALL appear first under a planned heading, newest `lastModified` first. Archived changes SHALL follow, newest archive date first, ties by `lastModified`. A spec with no such changes SHALL show an empty state line.

#### Scenario: Planned and archived changes
- **GIVEN** an active change and two archived changes each have a delta for `explorer-pane`
- **WHEN** the operator opens the `explorer-pane` spec
- **THEN** the History section lists the active change under the planned heading
- **AND** lists the two archived changes below it, newest archive date first

#### Scenario: Nested capability paths match exactly
- **GIVEN** a change has a delta only for `identity/user-auth`
- **WHEN** the operator opens the `user-auth` spec at the top level
- **THEN** that change is not listed in its History

#### Scenario: No related changes
- **WHEN** the operator opens a spec that no change has a delta for
- **THEN** the History section shows an empty state line

### Requirement: History entries summarize the delta
Each History entry SHALL show the change name, with an archived change's date prefix shown as its date rather than as part of the name, and the counts of added, modified, removed, and renamed requirements in that change's delta for the capability, omitting zero counts.

#### Scenario: Show operation counts
- **GIVEN** the archived change `2026-05-08-add-x` adds two requirements and modifies one in the capability
- **WHEN** the operator views the History section
- **THEN** the entry shows `add-x` with the date 2026-05-08
- **AND** shows two added and one modified, and no removed or renamed count

### Requirement: Change Affected Specs lists the touched capabilities
For a change, the system SHALL list each capability the change has a spec delta for, sorted by capability path, with the counts of added, modified, removed, and renamed requirements in that delta, omitting zero counts.

#### Scenario: List affected capabilities
- **GIVEN** a change has deltas for `search` and `explorer-pane`
- **WHEN** the operator opens the change
- **THEN** the Affected Specs section lists `explorer-pane` then `search`, each with its operation counts

#### Scenario: Change without deltas
- **WHEN** the operator opens a change that has no spec deltas
- **THEN** the Affected Specs section shows an empty state line

### Requirement: Relation entries open the related tab
Choosing a History entry SHALL open or focus that change's tab with its spec delta for the capability shown. Choosing an Affected Specs entry SHALL open or focus that capability's Spec tab. An Affected Specs entry whose capability has no main spec yet SHALL be marked as new and SHALL instead show that capability's delta in the Change tab.

#### Scenario: Open a change from History
- **WHEN** the operator chooses a History entry
- **THEN** the change's tab opens or is focused
- **AND** the change shows its spec deltas with the capability's delta in view

#### Scenario: Open a spec from Affected Specs
- **WHEN** the operator chooses an Affected Specs entry for an existing capability
- **THEN** that capability's Spec tab opens or is focused

#### Scenario: New capability in Affected Specs
- **GIVEN** a change adds a capability that has no main spec
- **WHEN** the operator chooses its Affected Specs entry
- **THEN** the entry is marked as new
- **AND** the Change tab scrolls to that capability's delta instead of opening a Spec tab

### Requirement: Relations refresh with project changes
The History and Affected Specs sections SHALL reflect the current files after live refresh, including when a change is archived or a delta is added or removed, without the operator reopening the tab.

#### Scenario: Archiving moves an entry
- **GIVEN** the operator views a spec whose History lists an active change
- **WHEN** that change is archived
- **THEN** the entry moves from the planned group to the archived list
