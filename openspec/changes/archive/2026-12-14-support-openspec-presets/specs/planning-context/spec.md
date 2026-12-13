## MODIFIED Requirements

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

## ADDED Requirements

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
