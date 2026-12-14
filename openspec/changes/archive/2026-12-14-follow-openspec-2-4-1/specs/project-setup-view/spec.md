## MODIFIED Requirements

### Requirement: Project Setup explains the two kinds of skills and how to switch
When skills are detected, Skills & Tools SHALL offer a collapsed comparison of machine-shared and project-specific skills that marks the kind the project uses. Each switch command SHALL be followed by the steps to take after running it, including committing the changed files and `openspec/config.yaml`, where the command records or clears `skillsScope: project`; the switch to machine-shared SHALL also say that each teammate runs `openspec update` after pulling.

#### Scenario: Compare the two kinds
- **GIVEN** the project uses machine-shared skills
- **WHEN** the operator expands "Machine-shared vs. project-specific skills"
- **THEN** both kinds are described side by side and the machine-shared one is marked as this project's

#### Scenario: Steps for switching to machine-shared
- **GIVEN** Skills & Tools offers `openspec init --scope global`
- **WHEN** the operator reads below the command
- **THEN** the steps say the command installs the skills in the home folder and removes the repository's copies, that the removed files are committed together with `openspec/config.yaml`, which no longer records `skillsScope: project`, and that each teammate then runs `openspec update`

#### Scenario: Steps for switching to project-specific
- **GIVEN** Skills & Tools offers `openspec init --scope project`
- **WHEN** the operator reads below the command
- **THEN** the steps say the skills are added to the repository while the machine-shared skills stay
- **AND** they say the added files are committed together with `openspec/config.yaml`, which now records `skillsScope: project`, so `openspec update` does not ask teammates to switch to machine-shared skills

## ADDED Requirements

### Requirement: Project Setup shows operation guidance
For a parsed config of a project without a `store:` pointer, Project Setup SHALL show an Operation Guidance section after Artifact Rules for the `operations:` key. It SHALL list the `apply` and `archive` guidance, say how many are set, open `config.yaml` at that key, and link the official docs. With none set it SHALL say how to start, or, when presets are linked, that the default preset may set them. With both, it SHALL say the preset's guidance comes first.

#### Scenario: Guidance set
- **GIVEN** the config sets `operations.apply.guidance` to `Run the linter before marking a task complete` and `operations.archive.guidance` to `Summarize what shipped before archiving`
- **WHEN** the operator opens Project Setup
- **THEN** Operation Guidance reads "2 set" and lists each line under `apply` and `archive`
- **AND** the section is listed at the top level of the outline after Artifact Rules

#### Scenario: Nothing set
- **GIVEN** the config has no `operations` key and links no preset
- **WHEN** the operator opens Project Setup
- **THEN** Operation Guidance reads "Not set", says it guides how agents apply and archive changes, and links its official docs

#### Scenario: Left to the preset
- **GIVEN** the config has no `operations` key and links preset `strict-tdd`
- **WHEN** the operator opens Project Setup
- **THEN** Operation Guidance says preset `strict-tdd` may set it instead of reading "Not set"

#### Scenario: Unknown operations are not shown
- **GIVEN** the config sets guidance under `operations.verify` only
- **WHEN** the operator opens Project Setup
- **THEN** Operation Guidance reads "Not set", because OpenSpec reads only `apply` and `archive`

#### Scenario: Pointer project
- **GIVEN** the project's config contains only `store: team`
- **WHEN** the operator opens Project Setup
- **THEN** no Operation Guidance section is shown
