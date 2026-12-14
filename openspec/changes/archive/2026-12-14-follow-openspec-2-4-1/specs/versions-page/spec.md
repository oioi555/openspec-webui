## ADDED Requirements

### Requirement: Versions page warns about edited machine skills
When the machine-wide skill status lists edited or unverified files, the Versions page SHALL show a warning under the machine row. The warning SHALL list the paths and say that `openspec update` asks before replacing or deleting them, and in scripts stops unless `--force` is passed. It SHALL advise saving the edits elsewhere first. Unverified files SHALL be described as files OpenSpec cannot check for edits.

#### Scenario: Edited skill on this machine
- **GIVEN** the machine-wide status is `update-available` and lists `~/.agents/skills/openspec/SKILL.md` as edited
- **WHEN** the operator opens the Versions page
- **THEN** a warning under the machine row names that path and says `openspec update` asks before replacing it

#### Scenario: Nothing edited
- **GIVEN** the machine-wide status lists no edited or unverified files
- **WHEN** the operator opens the Versions page
- **THEN** no warning is shown under the machine row
