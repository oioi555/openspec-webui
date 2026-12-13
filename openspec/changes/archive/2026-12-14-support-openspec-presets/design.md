# Design

## Context

OpenSpec 2.4.0 links presets in `openspec/config.yaml`:

```yaml
presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a…
    use: [strict-tdd]
  - path: ../openspec-presets   # relative to config.yaml's folder
    use: [lightweight]
```

The CLI reads this list strictly (`core/presets/links.js`). The first linked preset is the default for new changes. A change keeps its preset, recorded as `preset:` in its `.openspec.yaml`. A change gets:
- its preset's schema;
- context, rules, and operations, preset first and then the project's;
- lifecycle actions, preset first and then the project's.

Running `openspec lifecycle actions --json` against the 2.4.0 CLI in a scratch project (checked 2026-12-14) gives three results:
- **Collection present.** Output is `{ root, hooks, presets: [{ name, hooks }] }`. `hooks` holds only the project's own actions. A preset whose actions cannot be combined appears as `{ name, error: { issues, fix } }`, and a preset with no actions is left out. `presets` is present only when the project links presets.
- **Collection missing, or download failed.** The command exits 1 with `{ status: [{ code: "preset_collection_missing" | "preset_download_failed" | …, message, fix }] }`. Today the server reads this as `invalid`, so the page says "Lifecycle config invalid".
- **Repo link not yet downloaded.** The command first downloads the collection into OpenSpec's global data directory. This is the CLI's own behavior on any command, so the WebUI's existing lookup already triggers it.

## Goals / Non-Goals

**Goals:**
- Show which presets a project links, and how they combine with its config.
- Show preset lifecycle actions, and count them.
- Report preset problems as preset problems, with the CLI's fix.
- Re-pin the tool reference to v2.4.1.

**Non-Goals:**
- Showing a preset's rules or schema contents. No CLI command reports them merged, and reading them means reading downloaded collections from the CLI's cache, which is an internal layout. The preset's context is shown, because the CLI reports it.
- Running `openspec preset add|update|extract`. Project Setup stays read-only; the commands are named in the how-to text only.
- Showing which preset each change uses (`.openspec.yaml` `preset:`).

## Decisions

### Parsing `presets:`
- `parseConfigYaml` adds `presets` to `PLANNING_CONFIG_KEYS`, so its line is known for the editor link.
- `project.ts` reads the links leniently into `ParsedPlanningContext.presetLinks`:
  - `{ kind: 'repo', repo, sha, use }` or `{ kind: 'path', path, use }`, with `path` as written;
  - entries that fit neither are skipped, and `use` keeps only string names.

The CLI is the strict judge. Its errors reach the page through the lifecycle lookup, so the parser never marks the config invalid for `presets:`.

### Lifecycle result
`LifecycleActionsResult` changes in two ways:
- `ok` gains `presets: PresetLifecycle[]`, where `PresetLifecycle` is `{ name, hooks }` or `{ name, error: { issues, fix } }`. It is `[]` when absent. Preset hooks are normalized like the project's.
- A new status `{ status: 'preset-error', configPath, line, issues, fix }` covers a failed lookup whose status codes all start with `preset_`. `line` is the `presets:` key line. A mixed failure stays `invalid`.

On the client, `getLifecycleSectionState` handles both:
- `list` carries the project hooks plus a `presets` list of `{ name, hooks }`, and is `empty` only when neither has an action;
- `preset-error` is a new kind.

A separate helper, `getPresetProblems(result)`, returns `{ name | null, issues, fix }[]` from the per-preset errors or the `preset-error` status. The Presets card and the Dashboard notice both use it.

### Presets card
- **Placement.** It is a config item card like the others, shown first among them because a preset feeds all the rest. It is `planningSubsectionId('presets')` and joins `PLANNING_ITEM_CARDS` in the outline. A pointer project hides it, like the other items.
- **Header.** One sentence ("Use the same OpenSpec setup in many projects."), plus a badge:
  - "N set", counting linked preset names;
  - "Not set";
  - "Error" when `getPresetProblems` is non-empty.

  The docs line links `/docs/presets` and `#combine-a-preset-with-your-projects-settings`.
- **Body when linked.**
  - One row per link: the repo URL with the first 7 characters of `sha`, or the path, followed by its preset names as badges. The first preset gets a "Default for new changes" badge.
  - A combine line: a change gets its preset's schema; context, rules, operations, and lifecycle come from the preset, then this project.
  - A team line: everyone, CI included, needs OpenSpec 2.4.0 or later, because older versions ignore `presets:` silently. OpenSpec downloads repo collections on a teammate's next command.
- **Body when not linked.** The not-set panel names `openspec preset extract <name> <folder>` and `openspec preset add <name> <repo-or-folder>`.
- **Problems.** An error callout lists each problem's preset name (when known), its messages, and its fix.

### Lifecycle Actions with presets
- After the project's hook groups, each preset with actions gets a sub-heading ("From preset `strict-tdd`") and the same hook and action rendering.
- The badge count includes preset actions.
- For `preset-error`, the card shows an info callout saying actions can be listed once the presets load, with a pointer to the Presets card. Its badge reads "Unknown", using a new `project_setup_status_unknown` message.
- The Dashboard summary count (`projectSetupSummaryCore`) adds preset actions. Its notices gain `preset-problem` (warning), which opens `planningSubsectionId('presets')`.

### What the default preset adds to the item cards
`openspec instructions create --json` (2.4.0) returns `{ preset?, context?, root }`. `preset` names the default preset. `context` is the context new changes get: the preset's, then a blank line, then the project's. Checked 2026-12-14 against a scratch project:
- with both: `"Use TDD.\n\nProject own context."`;
- without presets: the project's context alone, and no `preset`;
- with a preset that cannot load: exit 1 with the same `preset_*` status as the lifecycle lookup.

The command only reads. The server wraps it like the lifecycle lookup:
- `readPresetContext(projectRoot)` returns `{ status: 'ok', preset, context }` or `{ status: 'unavailable' }`. It is served at `/api/preset-context`.
- Project Setup asks for it only when the parsed config links presets and is not a pointer, and asks again on each project refresh.

On the client, `splitPresetContext(merged, own)` finds the preset's part:
- the whole text when the project has no context;
- the text before `\n\n<own>` when it ends so;
- otherwise nothing, so a format the WebUI does not know never shows a wrong split.

Item cards then read:
- **AI Context.** A "From preset `<name>`" panel with the preset's part comes before the project's own context. With no context of its own, the badge reads "From preset".
- **Artifact Rules and Workflow Schema.** With none of their own and presets linked, the badge reads "In preset". The body says the preset may set them and its contents live in the preset. For Workflow Schema this replaces the built-in `spec-driven` line, which no longer holds. With rules of its own, a line says the preset's rules, if any, come first.

### Workflow Schema note
When `presetLinks` is non-empty, the Workflow Schema card adds one line naming the default preset. The line says new changes use that preset's schema, and `schema:` applies to changes created without a preset.

### Messages and docs
New messages go into all seven locales, without literal braces (paraglide placeholders). `openspecDocs.ts` gains `OPENSPEC_PRESETS_DOCS_URL` and `OPENSPEC_PRESETS_COMBINE_URL`. Both anchors were checked on the live page.

### Pin bump
Run `scripts/update-tool-reference.mjs --prepare v2.4.1`, then write the data after reviewing the dry-run diff. Update the tests that name the pin and the README's "tested with" line. If tools or scopes changed, stop and report. v2.4.1 shipped while this change was under way; its dry-run (2026-12-14) shows no tool or scope change, only skills 1.9.0 → 1.9.1, so the pin skips v2.4.0. Its `update --dry-run --json` adds `globalSkills` and keeps the fields the WebUI reads.

## Risks / Trade-offs

- [The lifecycle lookup can trigger a preset download and may hit its 15 s timeout] → On a timeout or unusable output the lookup reads as unavailable, and Lifecycle Actions hides as today. The next refresh succeeds once the download is done. No longer timeout is added.
- [Lenient parsing may list a link the CLI rejects] → The CLI's error then shows on the same card, so the operator sees both.
- [Rules and schema contents stay hidden] → The cards say they may come from the preset, and the Presets guide link says where. Reading the collection is a later change if wanted.
- [The merged context format could change] → The split only accepts the known shape; anything else shows the project's own context alone.
