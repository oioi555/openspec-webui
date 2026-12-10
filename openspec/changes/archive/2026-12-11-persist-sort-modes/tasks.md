## 1. Sort preference store

- [x] 1.1 Add `sortPreferencesCore.ts` with the six keys, their defaults, and parse/serialize that fall back to defaults on missing, malformed, or unknown values; verify unit tests registered in `scripts/test.mjs`
- [x] 1.2 Add `sortPreferences.svelte.ts` that loads from and saves to `openspec-sort-modes` and works without storage; verify by typecheck

## 2. Components

- [x] 2.1 Use the store in `projects-explorer-section.svelte`, `specs-tree-panel.svelte`, `ExplorerPane.svelte`, and `Dashboard.svelte` instead of local sort state; verify source-assertion tests for each control's key

## 3. Integration

- [x] 3.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass
- [x] 3.2 In a headless browser, change a sort, reload, and switch projects; verify the choice is kept

## Workflow follow-up

- Ask the operator to check the sort controls in the browser.
- Archive the change and commit it together after the operator approves.
