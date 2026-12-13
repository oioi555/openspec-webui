## ADDED Requirements

### Requirement: Project Setup follows the setup flow
Project Setup SHALL order its sections as a project is set up: Skills & Tools first, then Store, then the planning context. Its outline SHALL follow the same order.

#### Scenario: Pointer project with tools
- **GIVEN** the project has detected tools and declares a `store:` pointer
- **WHEN** the operator opens Project Setup
- **THEN** the page shows Skills & Tools, then Store, then the planning context

### Requirement: Project Setup shows the project's skills and tools
Project Setup's Skills & Tools section SHALL first say which skills the active project uses, with their version:
- machine-shared, when only global integrations are found: no rows, and a link to Settings, which lists and updates them;
- project-specific, when the repository keeps any integration: the repository rows, and whether `openspec/config.yaml` records `skillsScope: project`.

When nothing is detected, it SHALL show the zero-detection warning and `openspec init <project path>`.

#### Scenario: Shared skills up to date
- **GIVEN** the project uses the machine-shared skills and they match the OpenSpec CLI
- **WHEN** the operator opens Project Setup
- **THEN** Skills & Tools says that the project uses the machine-shared skills and shows their version
- **AND** does not list the machine-shared rows, but links to Settings Tools

#### Scenario: Own skills need an update
- **GIVEN** the project keeps project-specific skills and `openspec update` would change them
- **WHEN** the operator opens Project Setup
- **THEN** Skills & Tools says that the project-specific skills need an update
- **AND** offers a copyable `openspec update <project path>`

#### Scenario: Shared skills need an update
- **GIVEN** the project uses machine-shared skills that are older than the OpenSpec CLI
- **WHEN** the operator opens Project Setup
- **THEN** Skills & Tools says that the machine-shared skills need an update
- **AND** links to the Settings Versions section, which offers `openspec update`, instead of offering a command itself

#### Scenario: Nothing detected
- **GIVEN** no OpenSpec skills are detected for the project or on this machine
- **WHEN** the operator opens Project Setup
- **THEN** Skills & Tools shows the zero-detection warning and the copyable `openspec init <project path>`

### Requirement: Project Setup offers tool commands for the current state
The Skills & Tools section SHALL offer copyable commands for the project's path that match its skills:
- project-specific: `openspec init --tools <id>` to add a tool to this project, its picker including project-only tools;
- machine-shared: `openspec init --scope project` to switch to project-specific skills;
- nothing detected: `openspec init`.

Adding a tool to the machine-shared skills SHALL be offered in Settings. Command tokens SHALL stay in English. Copying SHALL NOT run the command.

#### Scenario: Add a tool to a project-scope repository
- **WHEN** the repository has project-scope skills, with or without `skillsScope: project` recorded
- **THEN** the add-tool command is labelled as adding to this project's skills and its picker includes project-only tools

#### Scenario: Machine-shared project
- **WHEN** the repository has no project-scope skills and machine-shared skills are detected
- **THEN** Skills & Tools offers switching to project-specific skills and no add-tool command
- **AND** Settings Tools offers adding a tool to the machine-shared skills, its picker leaving out project-only tools

### Requirement: Project Setup explains the two kinds of skills and how to switch
When skills are detected, Skills & Tools SHALL offer a collapsed comparison of machine-shared and project-specific skills that marks the kind the project uses. Each switch command SHALL be followed by the steps to take after running it, including committing the changed files; the switch to machine-shared SHALL also say that each teammate runs `openspec update` after pulling.

#### Scenario: Compare the two kinds
- **GIVEN** the project uses machine-shared skills
- **WHEN** the operator expands "Machine-shared vs. project-specific skills"
- **THEN** both kinds are described side by side and the machine-shared one is marked as this project's

#### Scenario: Steps for switching to machine-shared
- **GIVEN** Skills & Tools offers `openspec init --scope global`
- **WHEN** the operator reads below the command
- **THEN** the steps say the command installs the skills in the home folder and removes the repository's copies, that the removed files are committed, and that each teammate then runs `openspec update`

#### Scenario: Steps for switching to project-specific
- **GIVEN** Skills & Tools offers `openspec init --scope project`
- **WHEN** the operator reads below the command
- **THEN** the steps say the skills are added to the repository while the machine-shared skills stay, and that the added files are committed

### Requirement: Project Setup presents each planning config item with its docs
For a parsed config, Project Setup SHALL show Lifecycle Actions, and for a project without a `store:` pointer also AI Context, Artifact Rules, and Workflow Schema, each as a section of its own, listed at the top level of the outline. Each section SHALL show whether the item is set and link its official OpenSpec documentation page; an item that is not set SHALL say how to start using it. An unset Workflow Schema SHALL say that the built-in `spec-driven` schema is used.

#### Scenario: Nothing configured yet
- **GIVEN** the project's config sets only `schema: spec-driven`
- **WHEN** the operator opens Project Setup
- **THEN** AI Context, Artifact Rules, and Lifecycle Actions each read "Not set" with a line on how to use it and a link to its official docs page
- **AND** Workflow Schema reads "Set" and shows `spec-driven`

#### Scenario: Configured rules
- **GIVEN** the project's config sets rules for `proposal` and `tasks`
- **WHEN** the operator opens Project Setup
- **THEN** the Artifact Rules section reads "2 set" and lists both rules

#### Scenario: Pointer project
- **GIVEN** the project's config contains only `store: team`
- **WHEN** the operator opens Project Setup
- **THEN** no AI Context, Artifact Rules, or Workflow Schema section is shown

### Requirement: Project Setup offers moving to machine-wide skills
The Skills & Tools section SHALL offer `openspec init --scope global`, labelled as switching to the machine-shared skills, for a project-scope repository only when every configured tool supports global skills and no GitHub Copilot cloud agent files exist. Otherwise it SHALL show why the switch is not available.

#### Scenario: Offer moving to machine-wide skills
- **WHEN** the repository has project-scope skills for Claude Code and Codex only
- **THEN** the section offers `openspec init --scope global`

#### Scenario: Project-only tool blocks the move
- **WHEN** the repository has project-scope skills for a tool recorded as project install only
- **THEN** the section does not offer `openspec init --scope global` and names that tool as the reason

### Requirement: Skills wording names two kinds only
Skills & Tools, the Settings Tools section, and the Dashboard summary SHALL call the two kinds of skills "machine-shared" and "project-specific". A row for the `.agents` folder SHALL be named after the folder, without the word "shared", since it is shared between tools, not between projects.

#### Scenario: Dashboard summary wording
- **GIVEN** the project uses the machine-shared skills at the CLI version
- **WHEN** the operator views the Dashboard's Project Setup summary
- **THEN** the skills row reads "Machine-shared" with the version

#### Scenario: `.agents` row wording
- **WHEN** a detected row is the `.agents` folder read by Codex and Cursor
- **THEN** the row is labelled as the `.agents` folder with those tool names, without "shared"

### Requirement: Project Setup guides the artifact language
The AI Context section of a project's own config SHALL say that the artifact language is set by writing it into `context` in `openspec/config.yaml`, and that OpenSpec structural headings and the `SHALL` / `MUST` keywords stay in English.

#### Scenario: Artifact language hint
- **GIVEN** the project's config parses and the project does not point to a Store
- **WHEN** the operator opens Project Setup
- **THEN** the AI Context section says to write the artifact language into `context`
- **AND** says that structural headings and `SHALL` / `MUST` stay in English
