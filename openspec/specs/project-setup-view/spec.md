# project-setup-view Specification

## Purpose

Project Setup is the main tab that shows the active project's own OpenSpec setup, read-only and apart from the WebUI-wide Settings, and the Dashboard summary that leads to it.

## Requirements

### Requirement: Project Setup is a main tab for the active project
The system SHALL offer a Project Setup main tab, titled with the fixed label `Project Setup` in every locale, that shows the setup of the active project. Its header SHALL name the active project and state that the page covers that project only, as opposed to Settings. When the active project changes, the open tab SHALL show the new project's setup. With no active project, the tab SHALL show an empty state instead of another project's setup.

#### Scenario: Header names the project
- **GIVEN** the active project is `billing`
- **WHEN** the operator opens Project Setup
- **THEN** the tab is titled `Project Setup`
- **AND** the header names `billing` and says the page shows that project's own setup

#### Scenario: Project switch updates the open tab
- **GIVEN** Project Setup is open for project `billing`
- **WHEN** the operator activates project `ledger`
- **THEN** Project Setup shows the setup of `ledger`

#### Scenario: No active project
- **GIVEN** the Project Setup tab is open
- **WHEN** no project is active
- **THEN** the tab shows an empty state
- **AND** shows no setup of a previously active project

### Requirement: Project Setup is read-only
Project Setup SHALL NOT write any project file or run any command that changes the project. Changes SHALL go through the config file opened in the editor, or through terminal commands that the page shows as text.

#### Scenario: Changing a section
- **WHEN** the operator wants to change the AI context shown in Project Setup
- **THEN** the page offers to open the config file at that section
- **AND** offers no control that edits the value in place

### Requirement: Project Setup shows the planning context
Project Setup SHALL show the project's planning context as defined by `planning-context`: the config file in use, AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions, Parse Errors, Raw config.yaml, and Legacy project.md, each only when it applies, along with the invalid-config, migration-needed, and legacy notices. A project without a config file SHALL get an empty state that links the official setup guide.

#### Scenario: Parsed config
- **GIVEN** the project's config file parses and sets `context:` and `rules:`
- **WHEN** the operator opens Project Setup
- **THEN** the page shows the config file path, AI Context, Artifact Rules, and Workflow Schema

#### Scenario: Invalid config
- **GIVEN** the project's config file does not parse
- **WHEN** the operator opens Project Setup
- **THEN** the page shows the invalid-config notice, the parse errors, and the raw file content

#### Scenario: No config file
- **GIVEN** the project has no `openspec/config.yaml`
- **WHEN** the operator opens Project Setup
- **THEN** the page shows an empty state with a link to the official setup guide

### Requirement: Project Setup sends a pointer project's planning context to its Store
When the active project declares a `store:` pointer, its planning runs in the Store, so Project Setup SHALL NOT present the project's own config as its AI Context, Artifact Rules, or Workflow Schema. It SHALL instead say that these come from the named Store's config, next to the Store section's action that opens the planning Store. Lifecycle Actions, as the CLI resolves them for the project, parse errors of the project's own config, and a legacy `project.md` SHALL still show.

#### Scenario: Pointer project
- **GIVEN** the project's config contains only `store: team`
- **WHEN** the operator opens Project Setup
- **THEN** the planning context says that its AI context, artifact rules, and workflow schema come from Store `team`
- **AND** shows no AI Context, Artifact Rules, or Workflow Schema section and no "No schema configured" text

#### Scenario: Pointer project with lifecycle actions
- **GIVEN** the project points to Store `team`, whose config attaches one lifecycle action
- **WHEN** the operator opens Project Setup
- **THEN** the Lifecycle Actions section lists the action the CLI resolves for the project

### Requirement: Project Setup shows the Store relationship
When the active project is a Store root, declares a `store:` pointer, or declares `references:`, Project Setup SHALL show a Store section describing each relationship with the same states, actions, and terminal guidance as the Dashboard's Store display defined by `store-relationships`. A project with none of these SHALL get no Store section.

#### Scenario: Dedicated pointer project
- **GIVEN** the project declares `store: { id: team, checkout: dedicated }` and its checkout is bound
- **WHEN** the operator opens Project Setup
- **THEN** the Store section names `team`, marks the checkout as dedicated, and shows the bound path
- **AND** offers the action that opens the planning Store

#### Scenario: Store root
- **GIVEN** the project is a Store root without a pointer or references
- **WHEN** the operator opens Project Setup
- **THEN** the Store section says that the project is a Store

#### Scenario: No Store relationship
- **GIVEN** the project is not a Store root and declares no pointer or references
- **WHEN** the operator opens Project Setup
- **THEN** no Store section is shown

### Requirement: Dashboard summarizes the project setup
The Dashboard SHALL NOT show the planning context card. It SHALL show one Project Setup summary line naming the workflow schema and the number of lifecycle actions, leaving out what is unknown and the schema of a pointer project. Choosing the summary SHALL open Project Setup. The line SHALL also carry the Store navigation defined by `store-relationships`, so a Store relationship adds no second line.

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

### Requirement: Dashboard reports project setup problems
The Dashboard SHALL show each project setup problem as a notice: an invalid config file, a migration from legacy `project.md` still needed, a leftover legacy `project.md`, and a lifecycle config that the CLI reports invalid. Each notice SHALL open Project Setup at the section that explains it. A project without problems SHALL show no notice.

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

#### Scenario: No problems
- **GIVEN** the config parses, needs no migration, has no legacy `project.md`, and its lifecycle config is valid or absent
- **WHEN** the operator views the Dashboard
- **THEN** no project setup notice is shown
