# Design

## Context

See proposal.md for motivation and the specs for behavior. Relevant current state:

- `AppLayout.svelte` splits Explorer and Main Viewer with a shadcn-svelte `Resizable.PanelGroup`; the narrow layout (`DESKTOP_BREAKPOINT = 960`) shows the Explorer in a left `Sheet`. `layoutStore` persists Explorer width and collapse state in `localStorage` (`openspec-layout`).
- `MainViewer.svelte` owns one `overflow-auto` scroll container for Spec, Change, and Dashboard. `SettingsView.svelte` instead scrolls its own inner content element and renders its own section navigation (`<aside>`), tracking the current section with an `IntersectionObserver`.
- `renderMarkdown` already gives each heading an id `md-<slug>`, using a slugger created per render. The Change viewer renders each spec delta with its own `MarkdownRenderer`, so two deltas with the same requirement heading produce the same id.
- `GET /api/changes` returns `ChangeSummary` without deltas; `GET /api/changes/:name` returns `specDeltas` with parsed `operations`. `GET /api/specs/:name` returns the spec only.

## Goals / Non-Goals

**Goals:**
- One panel component and one outline contract used by all four main tab types.
- Scroll tracking and click-to-scroll implemented once, against the Main Viewer's scroll container.
- Relations computed on the server from data the parser already produces.

**Non-Goals:**
- Git history, authorship, or line-level diffs.
- Outlines for files shown only as "other files" previews beyond what the Change viewer renders as its shown file.
- Persisting the panel state per tab; the state is global like the Explorer's.

## Decisions

### Outline contract: views publish entries to a store
A new `outlineStore` holds, for the active tab, `{ tabId, entries: { id, label, level }[], related?: RelatedSection }`. Each view publishes its entries in an effect after render and clears them on destroy, keyed by its tab id so a late publish from an inactive tab is ignored. The panel only reads the store.
- Markdown views (Spec, Change) build entries with `extractMarkdownHeadings`, which runs the same Marked heading walk and slugger as `renderMarkdown`, so entry ids equal the rendered ids (tested) even for spec deltas that are still collapsed.
- An entry may carry a `reveal` callback; the Change viewer uses it to switch to the delta list and expand a delta before the panel scrolls to it.
- Dashboard and Settings build entries from their own section lists, using the element ids their cards already have (or gain).
- *Alternative*: query rendered headings from the DOM. Rejected: collapsed deltas have no rendered headings, and DOM queries tie publishing to render timing.

### One scroll root: the Main Viewer container
`MainViewer` exposes its scroll container to the outline logic. Settings stops scrolling internally and flows in that container like the other views, which also lets its `<aside>` be removed cleanly.
- Current-entry tracking uses a passive `scroll` listener throttled with `requestAnimationFrame`, comparing each entry element's top with the container's top (plus a small offset). The rule "last heading at or above the top, else the first" is a pure function over offsets and is unit-tested.
- *Alternative*: generalize Settings' `IntersectionObserver`. Rejected: its `rootMargin` heuristic does not express "last heading passed", and the spec defines that rule.
- Clicking an entry calls `scrollIntoView({ block: 'start' })` on the target and sets it current immediately; scroll events are ignored until the scroll settles, so a short final section stays marked.

### Unique heading ids in the spec delta list
`renderMarkdown` gains an optional id prefix. The Change viewer passes `md-<capability-slug>--` for each delta, and wraps each delta in an element with its own id for the capability-level outline entry. Fragment links inside a delta resolve against the same prefix so `markdown-links` anchor behavior is preserved.

### Relations on the server
- `GET /api/specs/:name` adds `relatedChanges: { name, displayName, isArchived, archivedDate, lastModified, counts }[]`, computed from the already parsed active and archived changes by exact capability path match, sorted as the spec requires. `counts` holds non-zero `added | modified | removed | renamed` totals from `DeltaOperation`.
- Affected Specs is computed on the client from the `specDeltas` the Change viewer already loads, plus the spec catalog to mark a capability as new. Operation counting lives in `src/shared/delta-counts.ts`, used by both sides.
- The Spec viewer reloads when either `specsRefreshTrigger` or `changesRefreshTrigger` fires, since adding a delta in a change does not touch the spec file.
- *Alternative*: add deltas to `ChangeSummary` and compute History on the client. Rejected: it grows every change list response for one view.

### Opening a change at a capability's delta
History entries open the change tab through `tabStore` with viewer state `{ focusDelta: <capability> }`. The Change viewer, on that state, selects its Specs group and scrolls to the capability wrapper, then clears the state, following the existing `searchNavigation` pattern.

### Layout and toggle
- `AppLayout` adds a third `Resizable.Panel` on the right with its own handle; `layoutStore` gains `outlineWidth` and `outlineCollapsed`, stored in the same `openspec-layout` entry with defaults (open, 240px) when absent.
- Width clamping mirrors the Explorer: the Outline Panel's maximum is reduced first so the Main Viewer stays at least 300px.
- The toggle is an icon button at the right end of the tab bar, present in both layouts; in the narrow layout it opens a right `Sheet` with the same panel component, and choosing an entry closes it.

## Risks / Trade-offs

- [Prefixed delta ids break existing deep links to a delta heading] → Only the in-app delta list is affected; fragment links inside a delta are rewritten with the same prefix and covered by tests.
- [Settings moving to the outer scroll container changes its sticky/scroll behavior] → Verify open-at-section requests (`initialSection` + `requestKey`) still land on the section; keep the existing tests for that flow.
- [Four panes crowd the 961–1300px range] → The Outline Panel yields width first and can be collapsed; its state persists.
- [Publishing entries after render can flicker on tab switch] → The panel keeps the last entries until the new tab publishes, keyed by tab id.

## Migration Plan

No data migration. Stored layout without the new keys falls back to defaults. Rollback is reverting the change; the extra `localStorage` keys are ignored by older builds.
