# dashboard-change-sorting Specification

## Purpose
Define sorting behavior for dashboard Active Changes and Recent Activity lists.

## Requirements

### Requirement: Dashboard Active Changes supports date and name sorting
The system SHALL allow operators to sort the dashboard Active Changes list by Date or Name. Date sorting SHALL be the default and SHALL order active changes by most recent modification first. Name sorting SHALL order active changes alphabetically by change name.

#### Scenario: Active Changes defaults to date sorting
- **WHEN** the dashboard renders the Active Changes list
- **THEN** the list is ordered by most recent modification first
- **AND** the sort control indicates Date sorting is active

#### Scenario: Operator sorts Active Changes by name
- **WHEN** the operator selects Name sorting for the dashboard Active Changes list
- **THEN** the list is reordered alphabetically by change name
- **AND** the sort control indicates Name sorting is active

### Requirement: Dashboard Recent Activity supports date and name sorting
The system SHALL allow operators to sort the dashboard Recent Activity list by Date or Name. Date sorting SHALL be the default and SHALL order activity items by day, newest first, and within one day by most recent modification first. Name sorting SHALL order activity items alphabetically by their displayed item name.

#### Scenario: Recent Activity defaults to date sorting
- **WHEN** the dashboard renders the Recent Activity list
- **THEN** the list is ordered by newest day first, and within one day by most recent modification first
- **AND** the sort control indicates Date sorting is active

#### Scenario: Operator sorts Recent Activity by name
- **WHEN** the operator selects Name sorting for the dashboard Recent Activity list
- **THEN** the list is reordered alphabetically by displayed item name
- **AND** the sort control indicates Name sorting is active

### Requirement: Dashboard and explorer share sorting behavior
The system SHALL use a shared sorting base for dashboard and explorer date/name sorting so matching list item types use consistent date order, name order, and tie-breaker behavior.

#### Scenario: Shared date and name sorting is applied
- **WHEN** dashboard and explorer lists are sorted by Date or Name
- **THEN** shared sorting helpers define the ordering behavior
- **AND** explorer section defaults remain unchanged

### Requirement: Dashboard Recent Activity distinguishes archived entries
The system SHALL preserve mixed Dashboard Recent Activity ordering while rendering active changes, archived changes, and specs with shared entity visual semantics. Archived change entries SHALL be visually distinguishable from active change entries before selection by using the shared archived-change icon and muted archive treatment.

#### Scenario: Render mixed recent activity with shared semantics
- **WHEN** the Dashboard renders Recent Activity containing active changes, archived changes, and specs
- **THEN** each item uses the shared entity visual semantics for its entity kind
- **AND** archived changes are visually distinguishable from active changes

#### Scenario: Preserve recent activity sorting behavior
- **WHEN** the operator sorts Dashboard Recent Activity by Date or Name
- **THEN** the existing Date and Name ordering behavior is preserved
- **AND** the visual distinction for archived entries does not change the sorted order

### Requirement: Sort choices persist in the browser
The system SHALL remember the Date/Name choice of each sort control separately in browser storage and SHALL restore it after a reload and after switching projects. This SHALL apply to the Projects panel, the Specs panel, the Explorer Active Changes and Archive sections, and the Dashboard Active Changes and Recent Activity lists. Until an operator picks an order, each control SHALL use its existing default. A stored value that is missing or unknown SHALL fall back to that default.

#### Scenario: Choice survives a reload
- **WHEN** the operator sorts the Projects panel by Date and reloads the page
- **THEN** the Projects panel is still sorted by Date
- **AND** the Specs panel still uses its own choice

#### Scenario: Choice survives a project switch
- **WHEN** the operator sorts Dashboard Active Changes by Name and switches to another project
- **THEN** Dashboard Active Changes is sorted by Name in that project too

#### Scenario: Unreadable stored value
- **WHEN** the stored sort preferences are missing, malformed, or hold an unknown mode
- **THEN** each affected control uses its default order

### Requirement: Recent Activity dates archived changes by archive date
In Dashboard Recent Activity, an archived change SHALL take the day of its archive date, and other items the local day of their last modification. An archived change SHALL show its archive date as `YYYY-MM-DD`.

#### Scenario: Old archive with new file times
- **GIVEN** `2026-12-09-add-a` was archived weeks ago and its files were rewritten today by a clone
- **WHEN** Recent Activity is in `Date` order
- **THEN** `add-a` is placed at 2026-12-09, after every item modified on a later day
- **AND** it shows `2026-12-09`

#### Scenario: Archived today
- **GIVEN** a change is archived today and a spec was modified yesterday
- **WHEN** Recent Activity is in `Date` order
- **THEN** the archived change is listed before the spec
