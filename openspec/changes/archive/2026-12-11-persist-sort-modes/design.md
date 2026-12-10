## Context

Six components keep a `$state<ExplorerSortMode>` of their own: `projects-explorer-section.svelte` and `specs-tree-panel.svelte` (default `name`), `ExplorerPane.svelte` for Active Changes and Archive, and `Dashboard.svelte` for Active Changes and Recent Activity (default `date`). Layout state already persists through `layoutCore.ts` under `openspec-layout`, using a pure parse/serialize core and a thin Svelte store.

## Goals / Non-Goals

**Goals:**
- Persist each control's choice independently, global to the browser.

**Non-Goals:**
- Per-project sort choices, new sort modes, or a Settings entry.

## Decisions

### A separate storage key with a pure core

Add `sortPreferencesCore.ts` (defaults, `parseSortPreferences`, `serializeSortPreferences`) and `sortPreferences.svelte.ts` (store with `get(key)` / `set(key, mode)`) under the key `openspec-sort-modes`. Keys: `projects`, `specs`, `explorerActiveChanges`, `explorerArchive`, `dashboardActiveChanges`, `dashboardRecentActivity`. A separate key keeps the layout format untouched; the core mirrors `layoutCore.ts` so it is unit tested without the DOM. Unknown or malformed values fall back to each key's default.

### Global, not per project

The choice reflects how the operator likes to read lists, not something about a project, so one setting per control follows the operator across projects.

### Components read and write the store

Each component replaces its local `$state` with the store value and its `onValueChange` calls `set`. Dashboard and Explorer Active Changes stay separate keys because they are separate controls today.

## Risks / Trade-offs

- Storage unavailable (private mode) → the store keeps working in memory with defaults, like the layout store.
