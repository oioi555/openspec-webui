## ADDED Requirements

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
