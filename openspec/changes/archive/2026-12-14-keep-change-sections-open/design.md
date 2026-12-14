# Design

## Context

The layout store keeps `sectionCollapsed`, a record with one flag per Explorer section: `active-changes`, `archive`, `projects`, `specs`, `search` and `validate`. It saves the record in `localStorage` under `openspec-layout`, next to the Explorer and Outline widths.

`setActivityPreset` replaces the whole record through `createPresetSectionState`, which opens the chosen section and collapses every other one. For Projects, Specs, Search and Validate, that marks `active-changes` and `archive` as collapsed. The record is then saved.

On load, `activityPreset` always starts at `home`, but `sectionCollapsed` comes from storage. So a reload after using one of those panels shows ACTIVE CHANGES and ARCHIVE collapsed.

Only `ExplorerSection` reads the record, and only when it gets a `section` prop. ACTIVE CHANGES and ARCHIVE are the only sections that pass `section`. The Projects, Specs, Search and Validation panels never read their flags. The Outline Panel uses `ExplorerSection` with its own `open` and `onToggle` props, outside the layout store.

## Goals / Non-Goals

**Goals:**
- ACTIVE CHANGES and ARCHIVE are always expanded, with no collapse control.
- No saved or preset-driven state can collapse them.
- Home and Archive keep focusing and scrolling to their section.

**Non-Goals:**
- Changing the Outline Panel's collapsible sections.
- Changing how the whole Explorer Pane collapses from the Activity Bar.
- Adding a scroll-to-top when the Archive icon is clicked while ARCHIVE is already focused. Today's behavior stays.

## Decisions

### Remove the section collapsed state entirely

Remove the following:
- `sectionCollapsed`, `createDefaultSectionState`, `setSectionCollapsed`, `toggleSection` and `createPresetSectionState` in the layout store;
- the saved field in `layoutCore.ts`.

`parsePersistedLayout` ignores a stored `sectionCollapsed`, and `serializeLayout` no longer writes it. A value saved by an earlier version is dropped at the next save.

`focusSection` and `setActivityPreset` keep setting `activityPreset` and `focusedSection`. `setActivityPreset` keeps opening the Explorer Pane or the narrow drawer.

Alternative considered: keep the record, and stop presets from touching sections that the target panel does not show. That fixes the reload bug but keeps a toggle nobody needs, plus state that can drift again.

### Add an always-open mode to `ExplorerSection`

Add a `collapsible` prop that defaults to `true`. With `collapsible={false}`:
- the section is always open;
- the header renders its icon, title and count as plain content instead of a `Collapsible.Trigger`;
- there is no chevron button.

The `section` prop now only drives the focused styling and the scroll-into-view effect. ACTIVE CHANGES and ARCHIVE pass `collapsible={false}`. The Outline Panel passes nothing, so it keeps today's behavior.

### Scrolling stays as is

The scroll effect in `ExplorerSection` runs when `focusedSection` matches the section and the section is open. Both sections are now always open, so Archive scrolls its header to the top and Home scrolls ACTIVE CHANGES into view, as before.

The `lastToggleScrollTime` guard stopped a double scroll after a header toggle on a section bound to the layout store. These sections no longer have a toggle, and the Outline Panel's collapsible sections never scroll, so remove the guard.

### Spec deltas

The validator refuses to drop scenarios from a MODIFIED requirement. So three requirements whose scenarios describe collapsing are REMOVED, and each is replaced by an ADDED requirement:
- "Explorer sections are collapsible";
- "Activity Bar selection applies explorer focus presets";
- "Explorer section headers scroll into view on programmatic focus".

The remaining requirements are MODIFIED in place. The local merge helper only handles ADDED, MODIFIED and RENAMED, so at archive time the REMOVED blocks are deleted from the main spec by hand, and the result is then validated.

## Risks / Trade-offs

- [A very long archive pushes ACTIVE CHANGES off screen when ARCHIVE is focused] → This is intended. Home scrolls back to ACTIVE CHANGES, and the list is short.
- [Manual e2e scripts under `scripts/e2e/` seed `sectionCollapsed` and expect collapsed sections] → Update the seeds and the expectations. These scripts are not part of `npm test`, and parts of them already describe the removed SPECS section, so they are edited but not run here.
