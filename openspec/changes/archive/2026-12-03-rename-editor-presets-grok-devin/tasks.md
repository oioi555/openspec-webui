# Tasks

## 1. Editor presets

- [x] 1.1 In `frontend/src/lib/components/layout/SettingsView.svelte`, change the `cursor` label to "Grok Build (formerly Cursor)" and the `windsurf` label to "Devin Desktop (formerly Windsurf)".
- [x] 1.2 In `frontend/src/lib/markdownLinks.ts`, map the `windsurf` preset to the `devin` scheme. Keep `OPEN_FILES_WITH_OPTIONS` values and order unchanged.

## 2. Tests

- [x] 2.1 Update `frontend/src/lib/markdownLinks.test.ts`: the `windsurf` preset builds `devin://file/x.ts:3`, and the `cursor` preset still builds `cursor://file/...`.
- [x] 2.2 Add or update a Settings test asserting the two new labels, and that a stored `windsurf` or `cursor` value is still recognized as a valid preference.

## 3. Verification

- [x] 3.1 Run `npm run typecheck` and `npm test`, and verify that both pass.
- [x] 3.2 Build, then check in a browser: Settings shows the new labels; with Devin Desktop selected, a local file link requests `devin://file/<path>:<line>`; with Grok Build selected, it requests `cursor://file/<path>:<line>`.
- [x] 3.3 Ask the operator to confirm that Devin Desktop and Grok Build open the file at the line from the WebUI.
- [x] 3.4 Run `openspec validate rename-editor-presets-grok-devin --strict` and verify that the change is valid.
