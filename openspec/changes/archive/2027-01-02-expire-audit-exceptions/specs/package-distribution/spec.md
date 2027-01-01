# Spec Delta

## ADDED Requirements

### Requirement: Audit exceptions end on their own
An audit exception SHALL count only while npm reports no fix within the declared version ranges for the affected package, and for at most 30 days after its approval date. An exception that no longer counts SHALL be treated as not approved, and the audit check SHALL name it and say why it ended. The maintainer MAY approve it again with a new date. While an exception counts, the check SHALL state its last valid day.

#### Scenario: A fix is released
- **GIVEN** an approved exception for an advisory that had no fix
- **WHEN** a fixed version within the declared ranges is released and the audit check runs
- **THEN** the check fails
- **AND** the output says that a fix is available for the named advisory

#### Scenario: Thirty days have passed
- **GIVEN** an exception approved on 2027-01-02 and still no fix
- **WHEN** the audit check runs on 2027-02-02
- **THEN** the check fails
- **AND** the output says that the exception ended on 2027-02-01 and needs a new approval

#### Scenario: Exception still counts
- **GIVEN** an exception approved on 2027-01-02 and no fix
- **WHEN** the audit check runs on 2027-02-01
- **THEN** the check passes
- **AND** the output names the advisory and 2027-02-01 as the last valid day

#### Scenario: Only an incompatible change would help
- **WHEN** npm offers no fix except a change outside the declared ranges, such as a downgrade of a direct dependency
- **THEN** this does not end the exception

#### Scenario: Approval date cannot be used
- **WHEN** the approval date of an exception is not a calendar date, or is more than one day in the future
- **THEN** the audit check fails and names the entry
