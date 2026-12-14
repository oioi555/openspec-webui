# Design

## Context

- **Version status:** `project-version-status.ts` runs `openspec update --dry-run --json` in each registered project. `parseUpdateDryRunOutput` keeps only the change count and the note codes. The machine-wide status is `update-available` when any run carries the `global-skills` note.
- **`globalSkills` in OpenSpec 2.4.1:**
  - The shape is `{ write: 'definite' | 'possible', toolSelectionPending?, changes: [{ path, action: 'add' | 'update' | 'delete', edit: 'clean' | 'edited' | 'unknown' }] }`.
  - `edit` is `edited` when the installed skill came from this release and a file differs from it. It is `unknown` when OpenSpec cannot tell, for example because the skill came from an earlier release or a file cannot be read. Paths are shown with `~/`.
  - When a project keeps its own skills, the run still lists `globalSkills`, as a preview of switching, but without the `global-skills` note.
- **Planning context:**
  - `src/parser/project.ts` normalizes the parsed config into `ParsedPlanningContext`, which holds the AI context, artifact rules, schema, key lines and preset links.
  - `config-yaml.ts` records the line of each key in `PLANNING_CONFIG_KEYS`.
  - Project Setup renders one card per item in `PlanningContextSections.svelte`. The order comes from `PLANNING_SUBSECTIONS` and `getShownPlanningSubsections`, which leaves AI Context, Artifact Rules and Workflow Schema out for a pointer project.
- **`operations` in OpenSpec:**
  - The shape is `operations.apply.guidance` and `operations.archive.guidance`, each a list of strings. Other operations and fields are dropped with a warning.
  - A preset can carry `operations`. Its guidance comes before the project's.
  - No CLI command returns the merged guidance without a change, so the WebUI shows the project's own guidance and only names the preset, as it does for Artifact Rules.

## Goals / Non-Goals

**Goals:**
- Switch steps that match what `init --scope` writes in 2.4.1.
- A visible warning before `openspec update` would touch edited machine skills.
- Operation Guidance shown like the other planning items.

**Non-Goals:**
- Showing a preset's own `operations` content.
- Running `openspec update` or `--force` from the browser. The WebUI stays read-only.
- Gating the new text on the CLI version. The tool reference is pinned to 2.4.1. With an older CLI, `openspec/config.yaml` may simply not change, and the step still does no harm.

## Decisions

### Machine skill edits come from the existing dry run

- **Parsing:** extend `UpdateDryRunResult` with `editedSkillFiles` and `unverifiedSkillFiles`, filled from `globalSkills.changes` only when the notes include `global-skills`.
- **Snapshot:** the machine status becomes `{ status, editedFiles: string[], unverifiedFiles: string[] }`. The lists are the union over all successful runs, deduplicated and sorted. Every run sees the same machine folders, but a run can fail or time out.
- **Client:** it treats missing lists as empty, so an older server answer still parses.

Alternative considered: run a separate `openspec update --dry-run --json` with no project. Rejected, because it would add a CLI run for data the per-project runs already return.

### Warning wording

The warning sits under the machine row, only when a list is non-empty. It shows the edited paths first, then the unverified ones, each as code, as follows:

- **First sentence:** `openspec update` asks before replacing or deleting these files, and in scripts it stops unless you pass `--force`.
- **Second sentence:** copy your edits elsewhere first if you want to keep them.
- **Unverified files:** "OpenSpec cannot check these for edits."

The warning uses the existing warning-callout styling from the Settings page.

### Operation Guidance as a planning item

- **Parsing:**
  - Add `operations` to `PLANNING_CONFIG_KEYS` for its key line.
  - Normalize `operations` in `project.ts` into `operationGuidance: { operation: 'apply' | 'archive'; guidance: string[] }[]`. Keep only `apply` and `archive`, in that order, with non-empty string lines.
  - On the client, the field is optional and defaults to empty.
- **Placement:** the subsection id is `operationGuidance`. It goes after `artifactRules` in `PLANNING_SUBSECTIONS` and `PLANNING_ITEM_CARDS`, and is left out for pointer projects like the other config items.
- **The card:**
  - The header uses the `Signpost` icon, the fixed label "Operation Guidance", one short description sentence, and a docs line linking `project-config#operations`, with the label "Project configuration › operations".
  - The status reads "N set", counting guidance lines.
  - Each operation shows a badge (`apply` or `archive`) and its lines as a list.
- **Presets:** the same rules as Artifact Rules. With no own guidance and a linked preset, the card reads "In preset" and shows the "may set" note. With both, it notes that the preset's guidance comes first.
- **Not set:** "Not set" and a how-to line that names `operations.apply.guidance` and `operations.archive.guidance`.

### Switch step text

Only the existing step messages change; no step is added:

- `project_setup_skills_to_project_step_2` names `openspec/config.yaml` and `skillsScope: project`.
- `project_setup_skills_to_shared_step_2` names `openspec/config.yaml` as changed too.

## Risks / Trade-offs

- [The lists of edited files can be long] → Paths are short, with `~/`. Show at most 5 per list, then "and N more".
- [`unknown` is common after upgrading from an earlier release, because the install record is a hash of the old release] → The wording says "cannot check", not "edited", so it does not alarm.
