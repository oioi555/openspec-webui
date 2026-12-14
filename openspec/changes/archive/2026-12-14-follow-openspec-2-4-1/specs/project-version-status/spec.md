## ADDED Requirements

### Requirement: Report edited machine-wide skill files
The machine-wide skill status SHALL list the machine skill files that `openspec update` would replace or delete and that a dry run marks under `globalSkills.changes` with `edit` set to `edited` or `unknown`, as two path lists without duplicates. Only dry runs carrying the `global-skills` note SHALL count. Both lists SHALL be empty when no such file is reported or the CLI does not report `globalSkills`.

#### Scenario: An edited skill file
- **GIVEN** a dry run carries the `global-skills` note and lists `~/.agents/skills/openspec/SKILL.md` with action `update` and edit `edited`
- **WHEN** the version status is refreshed
- **THEN** the machine-wide status is `update-available` and its edited list holds that path

#### Scenario: A file that cannot be checked
- **GIVEN** a dry run carries the `global-skills` note and lists a file with edit `unknown`
- **WHEN** the version status is refreshed
- **THEN** the machine-wide status lists that path as unverified

#### Scenario: A preview of switching is not counted
- **GIVEN** a project keeps its own skills and its dry run lists `globalSkills` without the `global-skills` note
- **WHEN** the version status is refreshed
- **THEN** none of those files are listed
