# Proposal

## Why

Settings is meant for the WebUI and this machine, and Project Setup for the active project. But the Settings Tools section is mostly about the active project: its own skills, its `skillsScope`, and `openspec init` commands that all take the project's path. It shows almost nothing without an active project. The artifact-language guidance in the Language section is also per project, and the Outline Panel's skills and tools rows still send the operator to Settings. As a result, the split between the two pages is unclear.

## What Changes

- Add a **Skills & Tools** section to Project Setup, placed first. It first says which of the two kinds of skills the project uses, with their version:
  - **machine-shared**: installed once on this machine and shared by every project, so nothing is set per project. Project Setup only says so and links to Settings, which lists them, adds tools to them, and updates them. Its one command switches the project to project-specific skills.
  - **project-specific**: kept in the repository. Project Setup lists them, shows whether `openspec/config.yaml` records `skillsScope: project`, and offers their update, adding a tool, and switching to the machine-shared skills.
  - With nothing detected, it shows the zero-detection warning and `openspec init <path>`.
  - A collapsed comparison explains what each kind means for the project and its team, and each switch command lists what to do after running it: commit the added or removed files, and, after a switch to machine-shared, have each teammate run `openspec update`.
- Name the two kinds "machine-shared" and "project-specific" everywhere, including the Dashboard summary, and stop calling the `.agents` folder "shared".
- Order Project Setup by the setup flow: Skills & Tools (what `openspec init` sets up), then Store (where planning lives, which decides what the next section shows), then the planning context.
- Give each planning config item (AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions) a card of its own with a set/not-set badge, a link to its official OpenSpec docs page, and, when not set, one line on how to start using it, so operators notice what they can configure. The Planning Context card keeps the config path, notices, parse errors, and the legacy `project.md`, and links the customize overview.
- Reduce the Settings Tools section to this machine:
  - the machine-shared skills list, and adding a tool to them when the active project uses them;
  - the tool reference and documentation links;
  - the refresh control;
  - a pointer to Project Setup for the active project's own skills and commands.
- Move the per-project artifact-language guidance (write the language into `context` in `openspec/config.yaml`; structural headings and `SHALL`/`MUST` stay English) to Project Setup's AI Context section. The Settings Language section keeps the display language and the copy-only new-project `openspec init --language` example, and says that each project sets its artifact language in Project Setup.
- Point the Outline Panel's skills and tools rows at Project Setup's Skills & Tools section instead of Settings.

The Settings Versions section is unchanged. It keeps the WebUI and CLI updates, the machine-wide skills row, and the list of every registered project, because that list spans projects.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `project-setup-view`: adds the Skills & Tools section, the tool commands moved from Settings, the artifact-language guidance, and the section order.
- `settings-view`: the Tools section keeps only this machine's skills, and the tool commands leave it; the Language section points per-project artifact language to Project Setup.
- `tool-integration-detection`: the zero-detection warning and the copyable `openspec init <path>` block move from the Settings Tools section to Project Setup.
- `command-preferences`: the read-only Tools settings section no longer shows the active repository's path and init command.
- `ui-localization`: the localized repository and init-command copy belongs to Project Setup.
- `outline-panel`: the Project Setup section's skills and tools rows open Project Setup.

## Impact

- Frontend:
  - `SettingsView.svelte`: the Tools section is trimmed and the Language block is reworded.
  - A new component holds the project's skills and tools, built from the current Tools markup and its helpers (`toolsGuidance.ts`, `projectStatusCore.ts`). The integration rows are shared with Settings.
  - `ProjectSetup.svelte`: the new section, the section order, and the outline entries.
  - `PlanningContextSections.svelte`: the language hint.
  - `ProjectStatusSection.svelte`: the row targets.
- Messages: new keys for the section, the skill status lines, and the reworded Settings copy, in all seven locales.
- Server and API: no change. Detection, tool reference, and project version status endpoints are reused.
