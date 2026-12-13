## MODIFIED Requirements

### Requirement: Dashboard summarizes the project setup
The Dashboard SHALL NOT show the planning context card. It SHALL show one Project Setup summary line naming the workflow schema and the number of lifecycle actions, the project's and its presets', leaving out what is unknown and the schema of a pointer project. Choosing the summary SHALL open Project Setup. The line SHALL also carry the Store navigation defined by `store-relationships`, so a Store relationship adds no second line.

#### Scenario: Summary of a parsed config
- **GIVEN** the config uses schema `spec-driven` and attaches two lifecycle actions
- **WHEN** the operator views the Dashboard
- **THEN** the summary line names `spec-driven` and two lifecycle actions
- **AND** no AI Context, Artifact Rules, or Raw config.yaml content is shown on the Dashboard

#### Scenario: Lifecycle lookup unavailable
- **GIVEN** the OpenSpec CLI cannot report lifecycle actions
- **WHEN** the operator views the Dashboard
- **THEN** the summary line names the schema and leaves out the lifecycle action count

#### Scenario: Summary opens Project Setup
- **WHEN** the operator chooses the summary line
- **THEN** the Project Setup tab opens or is focused

#### Scenario: Pointer project in one line
- **GIVEN** the project's config contains only `store: team`, and Store `team` is registered
- **WHEN** the operator views the Dashboard
- **THEN** one line shows Project Setup, Store `team`, and the action that opens the planning Store
- **AND** the line names no workflow schema
- **AND** no separate Store line is shown

#### Scenario: Summary looks like the other navigation cards
- **WHEN** the operator views the summary line
- **THEN** it shows no expand chevron, because choosing it opens another tab rather than expanding content

#### Scenario: Preset actions are counted
- **GIVEN** the project attaches one lifecycle action and its linked preset attaches two
- **WHEN** the operator views the Dashboard
- **THEN** the summary line names three lifecycle actions

### Requirement: Dashboard reports project setup problems
The Dashboard SHALL show each project setup problem as a notice: an invalid config file, a migration from legacy `project.md` still needed, a leftover legacy `project.md`, a lifecycle config that the CLI reports invalid, and a preset problem the CLI reports. Each notice SHALL open Project Setup at the section that explains it. A project without problems SHALL show no notice.

#### Scenario: Invalid config file
- **GIVEN** the project's config file does not parse
- **WHEN** the operator views the Dashboard
- **THEN** the Dashboard shows an error notice about the invalid config
- **AND** choosing it opens Project Setup at the parse errors

#### Scenario: Invalid lifecycle config
- **GIVEN** the CLI reports the lifecycle config as invalid
- **WHEN** the operator views the Dashboard
- **THEN** the Dashboard shows a warning notice about the lifecycle config
- **AND** choosing it opens Project Setup at Lifecycle Actions

#### Scenario: Preset problem
- **GIVEN** the CLI cannot load a linked preset collection
- **WHEN** the operator views the Dashboard
- **THEN** the Dashboard shows a warning notice about the presets
- **AND** choosing it opens Project Setup at Presets

#### Scenario: No problems
- **GIVEN** the config parses, needs no migration, has no legacy `project.md`, and its lifecycle config and presets are valid or absent
- **WHEN** the operator views the Dashboard
- **THEN** no project setup notice is shown

## ADDED Requirements

### Requirement: Project Setup shows linked presets
For a parsed config without a `store:` pointer, Project Setup SHALL show a Presets section before AI Context, at the outline's top level. It SHALL list each linked collection (`repo` with short `sha`, or `path`) with its preset names, mark the first preset as the default for new changes, and say how a preset combines with the project's settings. With nothing linked it SHALL say "Not set" and how to start.

#### Scenario: Linked preset
- **GIVEN** the config links preset `strict-tdd` from `https://github.com/acme/openspec-presets` at a commit
- **WHEN** the operator opens Project Setup
- **THEN** the Presets section reads "1 set", lists `strict-tdd` from that repo with its short commit, and marks it as the default for new changes

#### Scenario: No presets
- **GIVEN** the config has no `presets:`
- **WHEN** the operator opens Project Setup
- **THEN** the Presets section reads "Not set" and says how to turn a project's setup into a preset and how to link one

#### Scenario: Pointer project
- **GIVEN** the project's config contains only `store: team`
- **WHEN** the operator opens Project Setup
- **THEN** no Presets section is shown

### Requirement: Workflow Schema explains the schema with presets
When presets are linked, the Workflow Schema section SHALL say that new changes use the default preset's schema, naming that preset, and that the `schema:` key applies to changes created without a preset.

#### Scenario: Preset and schema both set
- **GIVEN** the config sets `schema: spec-driven` and links preset `strict-tdd`
- **WHEN** the operator opens Project Setup
- **THEN** Workflow Schema shows `spec-driven` and says new changes use preset `strict-tdd`'s schema

### Requirement: Config items show what a linked preset adds
For a project without a `store:` pointer that links presets, AI Context SHALL show the default preset's context, as the CLI resolves it for new changes, apart from the project's own context. Artifact Rules and Workflow Schema with no value of their own SHALL say the default preset may set them, naming it, instead of reading "Not set". When the CLI cannot resolve the context, AI Context SHALL show the project's own context only.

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
