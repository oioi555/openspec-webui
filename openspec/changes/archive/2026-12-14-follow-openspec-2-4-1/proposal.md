# Proposal

## Why

OpenSpec 2.4.1 changed two things the WebUI explains, and made a third, older setting more visible:

- `openspec init --scope project` now saves `skillsScope: project` in `openspec/config.yaml`, and `--scope global` clears it. The team commits that line so `openspec update` does not ask teammates to switch to machine-shared skills. Project Setup's switch steps still say to commit only the skill files.
- `openspec update` asks before it replaces or deletes machine-wide skill files you edited. In scripts, it stops unless you pass `--force`. `openspec update --dry-run --json` now lists those files under `globalSkills.changes`, with `edit` set to `edited` or `unknown`. The Versions page shows that the machine's skills need an update, but not that the update would touch your edits.
- The official OpenSpec skill now tells agents to put how-to-apply and how-to-archive instructions under `operations` in `openspec/config.yaml`. The setting itself is not new: OpenSpec has read it since the 1.x line, and presets can carry it too. Project Setup shows AI Context, Artifact Rules and Workflow Schema, but never showed `operations`, the one planning item still missing.

The pinned tool reference is already v2.4.1.

## What Changes

- Project Setup's skills switch steps say to commit `openspec/config.yaml` with the skill files:
  - for the switch to project-specific skills, because the config now records `skillsScope: project`;
  - for the switch to machine-shared skills, because the config no longer records it.
- The machine-wide skill status carries the machine skill files that the update would replace or delete and that the CLI marks as edited or unverifiable. The Versions page lists them under the machine row and says that `openspec update` asks before replacing them, so you can save your edits first.
- Project Setup gains an Operation Guidance section for `operations:`:
  - it lists the `apply` and `archive` guidance, opens `config.yaml` at that key, and links the official docs;
  - it says how to start when nothing is set;
  - it says what a linked preset may add, as Artifact Rules already does.

  Like the other planning items, it is not shown for a pointer project, whose config lives in its Store.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-setup-view`: the switch steps name `openspec/config.yaml`; a new Operation Guidance section.
- `project-version-status`: the machine-wide skill status lists edited or unverifiable skill files.
- `versions-page`: the machine row warns about edited skill files.

## Impact

- **Server**:
  - `src/server/project-version-status.ts`: parse `globalSkills.changes`.
  - `src/parser/config-yaml.ts`, `src/parser/project.ts` and `src/shared/types.ts`: read `operations`, and add a key line for it.
- **Frontend**:
  - `frontend/src/lib/types/api.ts`, `state/projectVersionStatusCore.ts`, `components/layout/SettingsView.svelte`;
  - `projectPlanningContext.ts`, `outlineEntries.ts`, `components/project-setup/PlanningContextSections.svelte`, `uiText.ts`, `openspecDocs.ts`.
- **Messages**: new and changed keys in all 7 locales.
- **Not changed**: no new CLI command is run. The existing `openspec update --dry-run --json` run already returns everything needed.
