# Spec Delta

## ADDED Requirements

### Requirement: Explorer Pane lists bookmarked specs
The Explorer Pane SHALL list the bookmarked specs in a section above Active Changes, with their count. Without a bookmark the section SHALL be hidden. (Demo sample, not a planned feature.)

#### Scenario: First bookmark
- **WHEN** the user bookmarks a spec and no other bookmark exists
- **THEN** the Bookmarks section appears above Active Changes with a count of 1

#### Scenario: Open a bookmark
- **WHEN** the user chooses a spec in the Bookmarks section
- **THEN** the spec opens in a tab
