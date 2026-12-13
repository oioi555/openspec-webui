## MODIFIED Requirements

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

## ADDED Requirements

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
