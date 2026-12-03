# Proposal

## Why

OpenSpec 2.3.0 adds lifecycle actions: a `lifecycle:` block in `openspec/config.yaml` that tells agents what to do before or after creating, applying, or archiving a change. The WebUI shows the rest of the planning config (AI context, rules, schema) on the Dashboard but not these actions, and `openspec validate --all --json` now reports lifecycle problems as an item of `type: "config"`, which the Validation panel shows as an unknown item that cannot be opened. Editing still happens in the user's editor, and the WebUI already knows how to open local files there (the "Open files with" preference), so the config should be one click away from where it is shown.

## What Changes

- The Dashboard planning context shows configured lifecycle actions read-only, grouped by hook, with each action's title, mode (`auto` or `suggest`), description, and instructions. The list comes from `openspec lifecycle actions --json`, so it follows the CLI's strict reader and store resolution. Invalid lifecycle config shows the CLI's issues instead. A CLI without the `lifecycle` command hides the section.
- Each planning context section (AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions) gets an "open in editor" action that opens the config file at that key's line, using the existing "Open files with" preference (copying the path when no editor is set).
- An invalid config shows the same action, opening the file at the first parse error's line.
- The Validation panel recognizes `type: "config"` items, shows them with a config label, and opening one opens the config file at the `lifecycle:` line instead of doing nothing.
- A problem inside the `lifecycle:` block alone (for example, a duplicate key) no longer marks the whole config invalid, matching the CLI, which reports it only as a lifecycle problem.

## Capabilities

### New Capabilities
- `planning-context`: how the Dashboard presents the project's planning config (AI context, artifact rules, workflow schema, lifecycle actions, invalid-config diagnostics) and opens the config file in the user's editor.

### Modified Capabilities
- `validation`: validation results include config items, which are labeled as config and open the config file in the editor.

## Impact

- Server: `src/parser/project.ts` (key line numbers, first parse error line, lifecycle-tolerant parsing), `src/server/routes/api.ts` (new lifecycle actions endpoint; config item path and line in validation results), shared types in `src/shared/types.ts`.
- Frontend: `frontend/src/lib/views/Dashboard.svelte`, `frontend/src/lib/projectPlanningContext.ts`, the Validation panel and `validation.svelte.ts`, a shared "open local file" helper extracted from `MarkdownRenderer.svelte`, API types, and messages in all seven locales.
- Requires OpenSpec 2.3.0 or later for lifecycle actions; older CLIs keep working without the section.
