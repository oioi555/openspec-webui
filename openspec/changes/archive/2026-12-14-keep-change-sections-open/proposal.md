# Proposal

## Why

The Explorer's default group holds two sections, ACTIVE CHANGES and ARCHIVE, and each can be collapsed. The collapsed state is saved in the browser. Switching to the Projects, Specs, Search or Validate panel saves both sections as collapsed, even though those panels never show them. After a reload the Explorer opens on the default group with both sections collapsed. Switching projects from the Projects panel and reloading is an everyday path, so the sections look "always collapsed".

Collapsing no longer earns its place. Specs moved to their own panel, so the default group has only these two sections. Active changes are a short list; only the archive grows long. The Archive icon already scrolls the ARCHIVE header to the top, so it does not need to collapse ACTIVE CHANGES to make room.

## What Changes

- ACTIVE CHANGES and ARCHIVE are always expanded. Their headers lose the chevron button, and clicking a header no longer collapses the section. Headers keep their title, icon, count, sort control, command shortcuts and focused styling.
- The Home icon focuses ACTIVE CHANGES and the Archive icon focuses ARCHIVE. Each scrolls its header into view as today. Neither collapses the other section.
- Switching to the Projects, Specs, Search or Validate panel no longer changes anything about these sections.
- The browser no longer saves a per-section collapsed state. A value saved by an earlier version is ignored.
- `ExplorerSection` gains an always-open mode for these two sections. The Outline Panel keeps using it as a collapsible section, unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `explorer-pane`: the default sections are always expanded; Activity Bar presets focus a section instead of collapsing the other; programmatic focus only scrolls.
- `change-browsing`: Home and Archive focus their section without collapsing the other.
- `activity-bar`: the Archive icon no longer collapses ACTIVE CHANGES.
- `shared-ui-parts`: `ExplorerSection` can render as an always-open section without a chevron or toggle.

## Impact

- `frontend/src/lib/state/layoutCore.ts`, `frontend/src/lib/state/layout.svelte.ts`: remove the saved section state and the preset collapse logic.
- `frontend/src/lib/components/shared/explorer-section/explorer-section.svelte`, `active-changes-explorer-section.svelte`, `archive-explorer-section.svelte`: always-open mode.
- Tests: `layoutCore.test.ts`, `validationPanel.test.ts`, plus a new source test for the always-open sections.
- Manual e2e scripts under `scripts/e2e/` that seed `sectionCollapsed` or expect a collapsed section.
- No server or API change. No new messages.
