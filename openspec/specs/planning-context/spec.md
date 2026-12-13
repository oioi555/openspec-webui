# planning-context Specification

## Purpose

Planning context shows the project's OpenSpec planning config on the Dashboard (AI context, artifact rules, workflow schema, lifecycle actions, and invalid-config diagnostics) and opens the config file in the user's editor for changes.

## Requirements

### Requirement: Project Setup shows configured lifecycle actions
The Project Setup planning context SHALL show the project's lifecycle actions read-only, as reported by `openspec lifecycle actions --json` for the project root. Actions SHALL be grouped by hook in the order the CLI reports, and each action SHALL show its title, its mode (`auto` or `suggest`), its description when present, and its instructions. The actions of each linked preset SHALL follow, grouped under the preset's name in the order the CLI reports.

#### Scenario: Actions grouped by hook
- **GIVEN** the config attaches action `notify` to `change.apply.before` in `suggest` mode and to `change.archive.completed` in `auto` mode
- **WHEN** Project Setup renders the planning context
- **THEN** a Lifecycle Actions section lists `change.apply.before` with `notify` marked `suggest`
- **AND** lists `change.archive.completed` with `notify` marked `auto`
- **AND** each entry shows the action's title and instructions

#### Scenario: No lifecycle block
- **GIVEN** the config has no `lifecycle:` block
- **WHEN** Project Setup renders the planning context
- **THEN** the Lifecycle Actions section states that no lifecycle actions are configured

#### Scenario: Store-backed project
- **GIVEN** the project's config points to a store with `store:`
- **WHEN** Project Setup renders the planning context
- **THEN** the lifecycle actions shown are the ones the CLI resolves for that project

#### Scenario: Preset actions
- **GIVEN** the project links preset `strict-tdd`, which attaches `run-tests` to `change.apply.completed`, and has no `lifecycle:` block of its own
- **WHEN** Project Setup renders the planning context
- **THEN** the Lifecycle Actions section lists `run-tests` under `change.apply.completed`, grouped under preset `strict-tdd`
- **AND** does not state that no lifecycle actions are configured

### Requirement: Invalid lifecycle config shows the CLI's issues
When the CLI reports the lifecycle config as invalid, the Lifecycle Actions section SHALL show each reported issue message and SHALL NOT show any actions. The rest of the planning context SHALL still render. A failure whose codes all start with `preset_` is a preset problem, not an invalid lifecycle config.

#### Scenario: Unknown hook
- **GIVEN** a trigger uses hook `change.nope`
- **WHEN** Project Setup renders the planning context
- **THEN** the Lifecycle Actions section shows the CLI's message about the unknown hook
- **AND** the AI Context, Artifact Rules, and Workflow Schema sections still render

### Requirement: Lifecycle actions degrade without CLI support
When the lifecycle actions lookup is unavailable, because the OpenSpec CLI is missing, too old to have the `lifecycle` command, or fails without usable output, Project Setup SHALL hide the Lifecycle Actions section and SHALL keep the rest of the planning context.

#### Scenario: CLI before 2.3.0
- **GIVEN** the installed OpenSpec CLI has no `lifecycle` command
- **WHEN** Project Setup renders the planning context
- **THEN** no Lifecycle Actions section is shown
- **AND** no error replaces the planning context

### Requirement: Lifecycle actions follow config changes
Project Setup and the Dashboard's Project Setup summary SHALL refresh the lifecycle actions when the project's planning context is refreshed after a config file change.

#### Scenario: Action added while Project Setup is open
- **GIVEN** Project Setup is open
- **WHEN** the user adds a lifecycle action to the config file and saves it
- **THEN** the Lifecycle Actions section shows the new action without a manual reload

#### Scenario: Action added while the Dashboard is open
- **GIVEN** the Dashboard is open
- **WHEN** the user adds a lifecycle action to the config file and saves it
- **THEN** the Project Setup summary line counts the new action without a manual reload

### Requirement: Planning context sections open the config in an editor
Each planning context section (AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions) SHALL offer an action that opens the config file at the line of that section's top-level key, following the "Open files with" preference. When the key is absent, the action SHALL open the file at line 1.

#### Scenario: Open rules in VS Code
- **GIVEN** the "Open files with" preference is VS Code
- **AND** `rules:` starts on line 12 of the config file
- **WHEN** the user activates the open action of the Artifact Rules section
- **THEN** the browser opens `vscode://file/<config path>:12`

#### Scenario: Copy path preference
- **GIVEN** the "Open files with" preference is left at its default
- **WHEN** the user activates the open action of any section
- **THEN** the config file's absolute path is copied to the clipboard
- **AND** a confirmation is shown

#### Scenario: Key not present
- **GIVEN** the config has no `schema:` key
- **WHEN** the user activates the open action of the Workflow Schema section
- **THEN** the config file opens at line 1

### Requirement: Invalid config opens at the first parse error
When the config file cannot be parsed, the invalid-config view SHALL offer the same open action, opening the file at the line of the first parse error, or at line 1 when no line is known.

#### Scenario: Syntax error on line 7
- **GIVEN** the config file has a YAML syntax error on line 7
- **AND** the "Open files with" preference is an editor
- **WHEN** the user activates the open action in the invalid-config view
- **THEN** the editor opens the config file at line 7

### Requirement: Lifecycle problems do not invalidate the planning context
Problems confined to the top-level `lifecycle:` block, such as duplicate keys inside it or a repeated `lifecycle:` key, SHALL NOT mark the planning context invalid. AI context, artifact rules, and workflow schema SHALL still be read. Errors outside the `lifecycle:` block SHALL still mark the planning context invalid.

#### Scenario: Duplicate key inside lifecycle
- **GIVEN** an action under `lifecycle.actions` repeats the `title` key
- **AND** the rest of the config is valid
- **WHEN** the project is parsed
- **THEN** the planning context is parsed, not invalid
- **AND** the AI context and artifact rules are shown

#### Scenario: Duplicate key outside lifecycle
- **GIVEN** the config repeats the top-level `schema` key
- **WHEN** the project is parsed
- **THEN** the planning context is marked invalid

### Requirement: Preset problems are reported as preset problems
When the lifecycle lookup fails with `preset_*` codes, or reports an `error` for a linked preset, the system SHALL keep the CLI's messages and fix and report them as a preset problem. A lookup that failed this way SHALL NOT list actions; Lifecycle Actions SHALL say that actions can be listed once the presets load.

#### Scenario: Collection not on this machine
- **GIVEN** the config links presets from a local folder that does not exist
- **WHEN** Project Setup renders the planning context
- **THEN** the Presets section shows the CLI's message and its fix
- **AND** Lifecycle Actions says actions can be listed once the presets load, not that the lifecycle config is invalid

#### Scenario: One preset's actions unusable
- **GIVEN** the CLI reports an `error` for preset `strict-tdd` and actions for preset `lightweight`
- **WHEN** Project Setup renders the planning context
- **THEN** the Presets section shows the error for `strict-tdd`
- **AND** Lifecycle Actions lists the project's actions and those of `lightweight`
