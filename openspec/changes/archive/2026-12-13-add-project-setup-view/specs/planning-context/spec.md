## RENAMED Requirements

- FROM: `### Requirement: Dashboard shows configured lifecycle actions`
- TO: `### Requirement: Project Setup shows configured lifecycle actions`

## MODIFIED Requirements

### Requirement: Project Setup shows configured lifecycle actions
The Project Setup planning context SHALL show the project's lifecycle actions read-only, as reported by `openspec lifecycle actions --json` for the project root. Actions SHALL be grouped by hook in the order the CLI reports, and each action SHALL show its title, its mode (`auto` or `suggest`), its description when present, and its instructions.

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

### Requirement: Invalid lifecycle config shows the CLI's issues
When the CLI reports the lifecycle config as invalid, the Lifecycle Actions section SHALL show each reported issue message and SHALL NOT show any actions. The rest of the planning context SHALL still render.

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
