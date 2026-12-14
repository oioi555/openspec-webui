# Tasks

## 1. Layout state

- [x] 1.1 In `frontend/src/lib/state/layoutCore.ts`, remove `sectionCollapsed` from `PersistedLayout`, `StoredLayout`, `createDefaultLayout`, `parsePersistedLayout` and `serializeLayout`, and remove `createDefaultSectionState`. A stored `sectionCollapsed` is ignored.
- [x] 1.2 In `frontend/src/lib/state/layout.svelte.ts`, remove the following, and keep `focusSection` and `setActivityPreset` setting the preset, the focused section and the Explorer open state:
  - `createPresetSectionState`;
  - the `sectionCollapsed` state and getter;
  - `setSectionCollapsed` and `toggleSection`.

## 2. Always-open sections

- [x] 2.1 In `explorer-section.svelte`, add a `collapsible` prop that defaults to `true`. With `collapsible={false}`, the section is always open, the header shows the icon, title and count without a `Collapsible.Trigger`, and there is no chevron button. The `section` prop only drives the focused styling and scroll-into-view.
- [x] 2.2 Pass `collapsible={false}` from `active-changes-explorer-section.svelte` and `archive-explorer-section.svelte`. Leave the Outline Panel unchanged.

## 3. Tests

- [x] 3.1 Update `layoutCore.test.ts`: a stored `sectionCollapsed` is ignored, other stored values still apply, and the serialized layout has no `sectionCollapsed`.
- [x] 3.2 Update `validationPanel.test.ts` and add source assertions for the following:
  - `ExplorerSection` has the `collapsible` prop;
  - ACTIVE CHANGES and ARCHIVE pass `collapsible={false}`;
  - the layout store no longer has `sectionCollapsed`, `setSectionCollapsed` or `createPresetSectionState`;
  - the Outline Panel does not pass `collapsible`.
- [x] 3.3 In `scripts/e2e/verify-ui.mjs` and `scripts/e2e/test-tabbar-ui.mjs`, drop the `sectionCollapsed` seeds and expect ACTIVE CHANGES and ARCHIVE to stay open.

## 4. Verify

- [x] 4.1 Run `npm test`, `npm run typecheck` and `openspec validate --all --strict`, and confirm that the vite watch bundle contains the change.
