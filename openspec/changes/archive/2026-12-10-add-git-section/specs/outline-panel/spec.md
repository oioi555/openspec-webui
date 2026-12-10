# Spec Delta

## MODIFIED Requirements

### Requirement: Outline Panel shows a related section for the active tab
Below the outline, the panel SHALL show the related sections supplied by the active tab when the tab has any: the History list for a Spec tab and the Affected Specs list for a Change tab, as defined by `spec-change-relations`, and Git, as defined by `git-status`, followed by Project Setup for the Dashboard tab. The Settings tab SHALL show no related section.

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

#### Scenario: Dashboard shows Git above Project Setup
- **GIVEN** the active project is in a Git repository
- **WHEN** the operator activates the Dashboard tab
- **THEN** the Outline Panel shows the outline, Git, and Project Setup in that order
- **AND** each can be collapsed on its own
