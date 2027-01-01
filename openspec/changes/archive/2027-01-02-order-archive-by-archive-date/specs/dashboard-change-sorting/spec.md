# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
