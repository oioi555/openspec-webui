# Tasks

## 1. Config parsing: key lines and lifecycle tolerance

- [x] 1.1 Add a shared server helper that reads a config file and returns the 1-based line of a top-level key, falling back to 1; verify with unit tests for present, absent, and `config.yml` files.
- [x] 1.2 In `parseProject()`, parse with a `LineCounter`. Add `keyLines` (context, rules, schema, lifecycle) to parsed planning context, and `firstErrorLine` to invalid planning context. Update shared and frontend types. Verify with parser tests for both cases.
- [x] 1.3 Make `parseProject()` ignore problems confined to the top-level `lifecycle:` block, following OpenSpec's `parseConfigYaml()` rules. Verify with tests for a duplicate key inside `lifecycle` (parsed), a repeated `lifecycle:` key (parsed), and a duplicate top-level `schema` (invalid).

## 2. Lifecycle actions endpoint

- [x] 2.1 Add `GET /api/lifecycle-actions` for the request's project. It runs `openspec lifecycle actions --json` with a short timeout and normalizes the output to `ok` (configPath, line, hooks), `invalid` (configPath, line, issue messages), or `unavailable` (missing CLI, no `lifecycle` command, unparseable output). Add API types and a client function. Verify with route tests that use a stubbed CLI for each status, plus an integration test against a fixture config when the installed CLI supports the command.

## 3. Shared file opener

- [x] 3.1 Move the editor/copy logic from `MarkdownRenderer.svelte` into a `$lib` module that exposes `openLocalFile(path, line)` and a label helper that follows the "Open files with" preference. Make the renderer use it, keeping the missing-file handling. Verify that the existing MarkdownRenderer and markdown link tests still pass, and add a unit test for the new module.

## 4. Dashboard planning context

- [x] 4.1 Add a Lifecycle Actions section to the planning context. It shows hooks in CLI order and each action's title, mode badge, optional description, and instructions. It shows an empty state when nothing is configured, the CLI's issues when the config is invalid, and nothing when the lookup is unavailable. The section is fetched on Dashboard load and again on project refresh. Verify with dashboard tests for each state and for a refetch after a project refresh.
- [x] 4.2 Add the open action to the AI Context, Artifact Rules, Workflow Schema, and Lifecycle Actions section headers, using `keyLines` (or the endpoint's line for lifecycle). Add it to the invalid-config view using `firstErrorLine`. Verify with tests that the editor URL carries the expected line and that the copy preference copies the path.
- [x] 4.3 Add the new UI strings to all seven locale files under `frontend/messages/`. Verify that `npm run typecheck` compiles the paraglide messages without missing keys.

## 5. Validation config items

- [x] 5.1 Normalize `type: "config"` items as `config` and give them `filePath` (from the CLI's `root.path`) and `line` (from the item id's top-level key). Extend `ValidationItemType` on server and client. Verify with normalization tests that use the 2.3.0 JSON shape.
- [x] 5.2 Add a `config` entity kind and label, show config items with it in the Validation panel, open them with the shared file opener instead of a tab, and add "Copy path" to their context menu. Verify with Validation panel tests that opening a config item builds the editor URL and opens no tab.

## 6. Integration checks

- [x] 6.1 Run `npm test` and `npm run typecheck`, and verify both pass.
- [x] 6.2 Using a scratch project with valid lifecycle actions, then invalid ones, check in the browser that the Dashboard section, the open actions (VS Code preference and copy preference), and the Validation panel config item behave as specified. Verify that `openspec validate support-lifecycle-actions --strict` passes.

## Workflow follow-up

- Ask before archiving; archive and commit together.
