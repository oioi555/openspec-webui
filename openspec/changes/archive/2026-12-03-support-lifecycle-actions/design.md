# Design

## Context

- The Dashboard's planning context is built from `Project.planningContext`, which `parseProject()` in `src/parser/project.ts` produces with `yaml.parseDocument()`. Any `document.errors` entry makes the whole context `invalid`.
- `openspec lifecycle actions --json` (OpenSpec 2.3.0+) prints `{ root, hooks: [{ hook, actions: [{ id, mode, title, description?, instructions }] }] }` and exits 0. When the lifecycle config is invalid, it prints `{ status: [{ severity, code, message, target, fix }] }` and exits 1. An older CLI rejects the unknown command without JSON.
- `openspec validate --all --json` adds an item `{ id: "lifecycle", type: "config", ... }`, and its `root.path` names the root that was validated. That root is the store root when the project uses a `store:` pointer. The server currently maps unknown types to `unknown`.
- `MarkdownRenderer.svelte` already turns a path and a line into an editor URL with `buildEditorUrl()` and the `openFilesWith` / `customEditorTemplate` preferences. It falls back to copying the path.

## Goals / Non-Goals

**Goals:**
- Read lifecycle actions the same way agents do, so the WebUI never disagrees with the CLI about which actions apply.
- Reuse one "open local file" behavior for Markdown links, planning context sections, and validation items.

**Non-Goals:**
- Editing the config or lifecycle actions inside the WebUI.
- Running or simulating lifecycle actions.
- Showing lifecycle actions anywhere except the Dashboard planning context.

## Decisions

### Lifecycle actions come from the CLI through a separate endpoint
- The server gets a new endpoint, `GET /api/lifecycle-actions`. It uses the request's project, resolved the same way as the other project-scoped endpoints, and runs `openspec lifecycle actions --json` in that project root.
- The endpoint returns one of three results:
  - `{ status: 'ok', configPath, line, hooks }`
  - `{ status: 'invalid', configPath, line, issues: string[] }`
  - `{ status: 'unavailable' }`
- `configPath` is derived from the CLI's `root.path`. `line` is the line of the `lifecycle:` key in that file.
- The Dashboard fetches the endpoint itself. It fetches again whenever the project entity refreshes.
- Why not parse `lifecycle:` in `parseProject()`: the CLI's reader is strict (unknown keys, hook names, modes) and resolves the root through the store. Copying it would drift from the CLI.
- Why not put the result on `Project` data: that would add a process spawn to every reparse and activation, and the main project path does not depend on the CLI today.

### Key lines come from the parser
- `parseProject()` parses with a `LineCounter`. It records the 1-based line of the top-level keys `context`, `rules`, `schema` and `lifecycle` in `planningContext.keyLines`.
- For an invalid config, it records `firstErrorLine` from the first error's `linePos`.
- The lifecycle endpoint and validation normalization use a small shared helper that reads the config file and returns the line of a top-level key. They need this because their config file can be the store's, not the project's.

### Lifecycle-tolerant parsing mirrors the CLI
- Errors are filtered following OpenSpec's `parseConfigYaml()`.
- Errors whose code is not `DUPLICATE_KEY` still make the config invalid.
- Every top-level `lifecycle` pair is dropped from the document before reading the other keys.
- A remaining `DUPLICATE_KEY` error makes the config invalid only when duplicates remain outside the dropped pairs, or when there was no `lifecycle` pair at all.

### Config validation items
- `ValidationItemType` gains `'config'`.
- For a config item, the server sets two fields:
  - `filePath`: the config file under the CLI's `root.path`, `config.yaml` preferred over `config.yml`
  - `line`: the line of the top-level key named by the item id, falling back to 1
- In the Validation panel, a config item uses the config entity kind and label. On open, it calls the shared file opener instead of `tabStore`. The context menu keeps "Copy name" and adds "Copy path".

### Shared file opener
- `openLocalFile(path, line)` moves out of `MarkdownRenderer.svelte` into a frontend module under `$lib`. It builds the editor URL from the preferences or copies the path with a confirmation.
- Markdown links keep their missing-file handling in the renderer and call the shared opener for existing files.
- Planning context sections show the open action as an icon button in the section header. Its tooltip follows the preference ("Open in editor" or "Copy path").

## Risks / Trade-offs

- [The CLI call adds latency to the Dashboard] → The call runs only on Dashboard load and project refresh, has a short timeout, and does not block the rest of the planning context.
- [`lifecycle actions` output may change in later OpenSpec versions] → The server normalizes the output defensively: unknown shapes become `unavailable`, and missing optional fields are dropped.
- [Tolerant parsing differs from the strict `yaml` result the server used before] → Unit tests cover the duplicate-key cases from the spec, and configs with no `lifecycle:` block parse exactly as before.
- [The line of a key inside a store config can differ from the project config] → Lines are always computed from the file that is actually opened.
