# Design

## Context

`SettingsView.svelte` (about 1270 lines) renders the Tools section from these parts:
- `commandPreferencesStore.availability`: the integrations detected for the active repository, global evidence included, plus `skillsScope`;
- `toolReferenceStore`: display names and scope support;
- the pure helpers in `toolsGuidance.ts`: `groupIntegrationsByScope`, `resolveToolCommandState`, `toolAddChoices`, `buildInitCommand`, and `integrationScopeKind`.

The integration rows and the copyable command blocks are snippets inside `SettingsView.svelte`.

The project's skill status for the Outline Panel comes from `deriveSkillsStatus(projectVersionStatusStore.snapshot, activePath)` in `projectStatusCore.ts`. The Versions section builds `openspec update <path>` from `buildProjectUpdateCommand` and the machine row from `PROJECT_UPDATE_COMMAND`.

Project Setup (`views/ProjectSetup.svelte`) composes components under `components/project-setup/` and publishes its outline with `projectSetupOutlineEntries`.

## Goals / Non-Goals

**Goals:**
- Move the project's skills and tools into Project Setup by moving the existing markup and helpers, not rewriting them.
- Leave Settings with only what does not depend on the active project's own files.

**Non-Goals:**
- No change to detection, the tool reference, or the version status API.
- No change to the Versions section's project list or the Commands section.
- No change to the add-tool picker's behaviour; it moves as it is.

## Decisions

### Shared integration rows
Move the `integrationRows` snippet into `components/project-setup/IntegrationRows.svelte` and the `commandBlock` snippet into `components/shared/CopyCommandBlock.svelte`.
- `IntegrationRows` takes the rows, the tool names, and the scope support.
- `CopyCommandBlock` takes a caption, the command, and a title, and copies through the same `copyToClipboard` helper that Settings uses today.

Both Settings and Project Setup render these components, so the rows look the same in both places.

*Alternative:* keep a copy of the rows in each view. This was rejected because the two copies would drift, as with the Store line before.

### `SkillsAndTools.svelte` owns the project's tools
`components/project-setup/SkillsAndTools.svelte` takes the following out of the Tools section's script:
- the availability and tool-reference state;
- `toolGroups`, `toolCommandState`, the add-tool picker state (`machineToolQuery`, `machineToolId`), and `filteredMachineToolChoices`;
- `activeRepositoryPath`.

It answers one question first: which skills does this project use? `projectSkillsMode(integrations)` (in `toolsGuidance.ts`) returns `project` when the repository keeps any integration, the same rule as the server's `detectSkillsScope`; `shared` when only global integrations are found; and `none` when nothing is found. The section then renders by mode:
- **none**: the zero-detection warning and `openspec init <path>`.
- **shared** (machine-shared): a badge and one sentence that the project uses the machine-shared skills, with their version. Nothing about them is set per project, so no rows are listed. A button opens Settings Tools, or Settings Versions when they need an update, with a warning that one update there covers every project. The only command is switching to project-specific skills (`--scope project`).
- **project** (project-specific): a badge and sentence, the version, `openspec update <path>` when outdated, the repository rows through `IntegrationRows` with the `skillsScope` line, then adding a tool to this project and switching to the machine-shared skills (or why that is blocked).

`openspec update --force <path>` for leftover 1.x files shows in both modes, since those files are in the repository.

The add-tool picker moves into `components/project-setup/AddToolCommand.svelte` (`projectPath`, `target: 'machine' | 'repository'`).

A refresh control in the section header calls `commandPreferencesStore.refreshAvailability()`, as Settings does today.

### Explaining the kinds and the switches
The status says which kind the project uses, but not what choosing the other one means. A collapsible "Machine-shared vs. project-specific skills", closed by default, compares both side by side (where they live, how they are updated, what teammates need) and marks the kind this project uses. Each switch command is followed by numbered steps taken from what `openspec init --scope` does in OpenSpec 2.4.0: `--scope project` adds the skills to the repository and leaves the machine-shared ones in place; `--scope global` installs the skills in the home folder, then removes the repository's copies, and stops without removing anything if one was changed by hand. Both end with committing the files; after a switch to machine-shared, each teammate runs `openspec update` and answers Yes to set up their tools. The text stays in the messages, not a separate help page, so it sits next to the command it explains.

### Config items as cards of their own
The planning context was one card whose subsections looked alike, so an unset item read as a dashed line and nothing more. Each config item now gets its own card: AI Context (`project-config#context`), Artifact Rules (`project-config#rules`), Workflow Schema (`customize-schemas`), and Lifecycle Actions (`lifecycle-actions`). The header carries a badge (set, a count, not set, or error) and the "See OpenSpec docs:" link; an unset item says what writing it in `config.yaml` does. An unset schema says the built-in `spec-driven` is used, as the CLI defaults to it. The anchors were checked against the live pages. The Planning Context card keeps the config path, notices, a pointer project's Store note, parse errors, raw config, and the legacy `project.md`, and introduces the items with a link to the customize overview. A pointer project still shows no AI Context, Artifact Rules, or Workflow Schema card. The DOM ids stay `planningSubsectionId(...)`, so Dashboard links keep working; the outline lists the item cards at level 1.

### Wording: two kinds only
The UI used "shared", "own", "this machine", "machine-wide", and "this repository" for the same split, and "shared `.agents`" for a folder shared between tools. Every label now says **machine-shared** or **project-specific** (ja: マシン共有 / プロジェクト固有). The `.agents` rows are named after the folder ("`.agents` folder (Codex, Cursor)"), and the scope-kind badges become "Reads `.agents`" and "Tool's own home folder".

### Settings Tools after the move
The section keeps:
- its header: description, docs links, tool reference button, and refresh;
- the Machine-shared skills group through `IntegrationRows`;
- its empty state;
- `AddToolCommand target="machine"` when the active project uses the machine-shared skills. The command still takes a project path, and for a project-specific project it would add to that repository, so it is not offered then.

It replaces the repository group and the other commands with a button that calls `tabStore.openProjectSetup({ initialSection: PROJECT_SETUP_OUTLINE_IDS.skillsAndTools })`.

The section description (`settings_tools_description`) is reworded to describe the machine-shared skills only.

### Language
- `PlanningContextSections.svelte` adds two hints below the AI Context description: write the artifact language into `context`, and structural headings and `SHALL`/`MUST` stay English. These use the new `project_setup_artifact_language` and the existing `settings_language_structural_keywords`. The hints appear only in the non-pointer branch, because a pointer project's context is the Store's.
- In Settings, the artifact-language block drops its help tooltip and uses a reworded `settings_language_artifact_description` that points to Project Setup. The new-project `openspec init --language` example stays.

### Order and outline
`PROJECT_SETUP_OUTLINE_IDS` gains `skillsAndTools`. `projectSetupOutlineEntries` takes `hasSkillsAndTools` and lists it first. `ProjectSetup.svelte` renders Skills & Tools, then Store, then the planning context. Skills & Tools always shows for an active project, because the CLI answer or its unknown state is always meaningful.

### Outline Panel rows
In `ProjectStatusSection.svelte`, `openSettings('versions' | 'tools')` becomes `openProjectSetupAt(PROJECT_SETUP_OUTLINE_IDS.skillsAndTools)` for both rows. The Store row keeps its own target.

### Section title
The fixed English label is `FIXED_LABELS.common.skillsAndTools = 'Skills & Tools'`, matching the other Project Setup headings.

## Risks / Trade-offs

- [`settingsTab.test.ts` renders `SettingsView` under each locale and checks a list of message keys, including Tools keys] → Keep that list in step with what Settings still renders, and move the repository and command keys to Project Setup tests.
- [Some operators may still look for the init command in Settings] → The Settings Tools section points to Project Setup with a direct button.
- [The `ja` wording of moved messages mentions Settings] → Review the moved message values and reword the ones that name Settings.
