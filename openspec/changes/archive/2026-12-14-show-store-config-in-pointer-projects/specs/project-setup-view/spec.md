## MODIFIED Requirements

### Requirement: Project Setup sends a pointer project's planning context to its Store
For a project with a `store:` pointer, Project Setup SHALL NOT present the project's own config as its planning items. It SHALL show the planning items of the root the CLI resolves for the project, marked as the named Store's, or, when that root cannot be resolved, say they come from the Store's config with the CLI's reason. Lifecycle Actions as the CLI resolves them, parse errors of the project's own config, and a legacy `project.md` SHALL still show.

#### Scenario: Pointer project
- **GIVEN** the project's config contains only `store: team`, and Store `team` is registered with context `Store context.`
- **WHEN** the operator opens Project Setup
- **THEN** AI Context shows `Store context.` and says it comes from Store `team`
- **AND** Artifact Rules, Operation Guidance, and Workflow Schema show the Store's values
- **AND** their open-in-editor actions open the Store's `config.yaml`

#### Scenario: Pointer project with lifecycle actions
- **GIVEN** the project points to Store `team`, whose config attaches one lifecycle action
- **WHEN** the operator opens Project Setup
- **THEN** the Lifecycle Actions section lists the action the CLI resolves for the project

#### Scenario: Store not registered
- **GIVEN** the project's config contains only `store: team`, and no Store `team` is registered on this machine
- **WHEN** the operator opens Project Setup
- **THEN** the planning context says its items come from Store `team`'s config and shows the CLI's reason
- **AND** no AI Context, Artifact Rules, Operation Guidance, or Workflow Schema section is shown

#### Scenario: Dedicated checkout not bound yet
- **GIVEN** the project declares `store: { id: team, checkout: dedicated }` and has no binding
- **WHEN** the operator opens Project Setup
- **THEN** the planning context names Store `team` and shows the CLI's reason instead of the Store's items

### Requirement: Project Setup presents each planning config item with its docs
For a parsed config, Project Setup SHALL show Lifecycle Actions, AI Context, Artifact Rules, and Workflow Schema, the latter three from the shown config, each as a section of its own at the top level of the outline. Each section SHALL show whether the item is set and link its official OpenSpec documentation page; an item that is not set SHALL say how to start using it. An unset Workflow Schema SHALL say that the built-in `spec-driven` schema is used.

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
- **GIVEN** the project's config contains only `store: team`, and Store `team` cannot be resolved
- **WHEN** the operator opens Project Setup
- **THEN** no AI Context, Artifact Rules, or Workflow Schema section is shown

### Requirement: Project Setup shows operation guidance
For a parsed config, from the project's own config or a pointer project's Store's, Project Setup SHALL show an Operation Guidance section after Artifact Rules for the `operations:` key. It SHALL list the `apply` and `archive` guidance, say how many are set, open `config.yaml` at that key, and link the official docs. With none set it SHALL say how to start, or, when presets are linked, that the default preset may set them. With both, it SHALL say the preset's guidance comes first.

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
- **GIVEN** the project's config contains only `store: team`, and Store `team` cannot be resolved
- **WHEN** the operator opens Project Setup
- **THEN** no Operation Guidance section is shown

### Requirement: Config items show what a linked preset adds
When the shown config links presets, whether the project's own or a pointer project's Store's, AI Context SHALL show the default preset's context, as the CLI resolves it for new changes, apart from the project's own context. Artifact Rules and Workflow Schema with no value of their own SHALL say the default preset may set them, naming it, instead of reading "Not set". When the CLI cannot resolve the context, AI Context SHALL show the project's own context only.

#### Scenario: Preset context
- **GIVEN** the project's config sets context `Project own context.` and links preset `strict-tdd`, whose context is `Use TDD.`
- **WHEN** the operator opens Project Setup
- **THEN** AI Context shows `Use TDD.` under preset `strict-tdd`, then `Project own context.`

#### Scenario: Context only from the preset
- **GIVEN** the project's config sets no context and links preset `strict-tdd`, whose context is `Use TDD.`
- **WHEN** the operator opens Project Setup
- **THEN** AI Context reads "From preset" and shows `Use TDD.`

#### Scenario: Rules and schema left to the preset
- **GIVEN** the project's config sets no rules and no schema, and links preset `strict-tdd`
- **WHEN** the operator opens Project Setup
- **THEN** Artifact Rules and Workflow Schema read "In preset" and name `strict-tdd`
- **AND** Workflow Schema does not say the built-in `spec-driven` schema is used

#### Scenario: CLI cannot resolve the context
- **GIVEN** the project links a preset whose collection is not on this machine
- **WHEN** the operator opens Project Setup
- **THEN** AI Context shows the project's own context only
