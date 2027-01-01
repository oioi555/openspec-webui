# Spec Delta

## Purpose

Keeps the specs a person works with at hand. Demo sample, not a planned feature.

## ADDED Requirements

### Requirement: Specs can be bookmarked
The header of a spec SHALL offer a button that adds the spec to the bookmarks or removes it. The button SHALL show whether the spec is bookmarked.

#### Scenario: Bookmark a spec
- **WHEN** the user chooses the bookmark button of a spec without a bookmark
- **THEN** the spec is bookmarked
- **AND** the button shows the new state

### Requirement: Bookmarks belong to one project
The system SHALL keep the bookmarks of each project separately and SHALL restore them after a reload.

#### Scenario: Switch the project
- **WHEN** the user switches to another project
- **THEN** only the bookmarks of that project are shown

#### Scenario: Bookmarked spec is missing
- **WHEN** a bookmarked spec does not exist on the current branch
- **THEN** it is not listed
- **AND** it is listed again once the spec is back
