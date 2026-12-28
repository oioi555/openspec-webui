# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Distributed dependency set avoids known fixable audit findings`
- TO: `### Requirement: Dependency set has no unapproved audit findings`

## MODIFIED Requirements

### Requirement: Dependency set has no unapproved audit findings
The repository SHALL have no `npm audit` finding, in runtime or development dependencies, that the maintainer has not approved as an exception. Whether a fix is available SHALL NOT decide whether a finding counts. The release verification SHALL enforce this before a new package version is published.

#### Scenario: Maintainer verifies dependency advisories
- **WHEN** the maintainer prepares a dependency update or a release
- **THEN** the audit check covers runtime and development dependencies
- **AND** it passes only when every reported advisory is an approved exception or no advisory is reported

#### Scenario: Unapproved finding stops the release
- **WHEN** the release verification finds an advisory that is not an approved exception
- **THEN** the verification fails before anything is published
- **AND** the output names the affected package, the severity, and the advisory

#### Scenario: Audit cannot be completed
- **WHEN** the audit result cannot be obtained, for example because the registry is unreachable
- **THEN** the audit check fails instead of reporting a clean result

#### Scenario: Maintainer verifies package after dependency updates
- **WHEN** dependency metadata or lockfile entries are updated
- **THEN** the existing test, typecheck, build, and package verification workflows pass before publishing

## ADDED Requirements

### Requirement: Audit exceptions are approved one advisory at a time
An audit exception SHALL be recorded in the repository with the advisory ID, the reason, and the date the maintainer approved it. An exception SHALL apply only to the advisory it names.

#### Scenario: New advisory for a package that already has an exception
- **WHEN** a package with an approved exception gets another advisory
- **THEN** the audit check fails until the new advisory is fixed or approved

#### Scenario: Incomplete exception
- **WHEN** a recorded exception lacks the advisory ID, the reason, or the approval date
- **THEN** the audit check fails and names the incomplete entry

#### Scenario: Exception is no longer needed
- **WHEN** a recorded exception matches no reported advisory
- **THEN** the audit check passes and reports that the exception can be removed
