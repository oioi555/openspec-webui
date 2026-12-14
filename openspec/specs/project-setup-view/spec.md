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

### Requirement: Project Setup shows the Store relationship
For a project with a config file, Project Setup SHALL always show a Store section. When the active project is a Store root, declares a `store:` pointer, or declares `references:`, the section SHALL describe each relationship with the same states, actions, and terminal guidance as the Dashboard's Store display defined by `store-relationships`. A project with none of these SHALL get the section with its setup type and guidance only.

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
- **THEN** the Store section is shown, named repo-local, with the explanation of Stores and the team steps
- **AND** it shows no relationship line and no action that opens a Store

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

### Requirement: Project Setup names the project's Store setup type
The Store section SHALL name the project's setup type with the official Stores guide terms: "Store" for a Store root, "store-only" for a project with a `store:` declaration, and "repo-local" otherwise. Declared `references:` SHALL be marked as read-only references beside the type. When Store discovery is unavailable and the project has no `store:` declaration, the section SHALL NOT claim a type. A one-line note SHALL say what the shown type means for the team.

#### Scenario: Store-only project
- **GIVEN** the project's config declares `store: team`
- **WHEN** the operator opens Project Setup
- **THEN** the Store section is marked "store-only"
- **AND** the note says each teammate clones the Store and registers it on their machine

#### Scenario: Repo-local project with references
- **GIVEN** the project has its own specs and declares `references: [team]`
- **WHEN** the operator opens Project Setup
- **THEN** the Store section is marked "repo-local" and shows that it reads references
- **AND** the note says referenced Stores are read from the checkout registered on each machine

#### Scenario: Discovery unavailable
- **GIVEN** Store discovery is unavailable and the project declares no `store:`
- **WHEN** the operator opens Project Setup
- **THEN** the Store section shows no setup type badge and still shows the explanation and the team steps

### Requirement: Project Setup explains Stores and the team steps
The Store section SHALL say briefly what a Store is, when one helps, and that most projects stay repo-local. A collapsed "Using a Store with your team", closed by default, SHALL list in order: create and push a Store, join it on each machine, connect a repo with `store:`, read another Store's specs with `references:`, and use a dedicated checkout per Git worktree. Commands SHALL stay in English. As on the other sections, the header SHALL link the Stores guide.

#### Scenario: Team steps
- **WHEN** the operator expands "Using a Store with your team"
- **THEN** the steps show `openspec store setup` for the person creating the Store, and `openspec store register <path>` for each teammate after cloning it

#### Scenario: Guide links
- **WHEN** the operator reads the Store section header
- **THEN** below the explanation, the "See OpenSpec docs:" line links the Stores guide's sections on when a Store helps, the setup types, and setting up a Store, as the other sections' headers do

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
