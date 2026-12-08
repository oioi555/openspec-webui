# Proposal

## Why

Every main tab (Spec, Change, Dashboard, Settings) renders long vertical pages, but only Settings offers in-page navigation, and it places that navigation on the left of its own content, out of step with the rest of the layout. Operators also cannot see, from a spec, which changes shaped it, or jump from a change to the specs it touches without reading every delta.

## What Changes

- Add a right-side Outline Panel to the desktop layout, shared by every main tab. Its upper part lists the open document's sections; clicking one scrolls the Main Viewer to it, and the entry for the section in view is highlighted as the viewer scrolls.
- Each view supplies its own outline entries: Spec headings, the headings of the file shown in the Change viewer, Dashboard cards with the planning context subsections, and Settings sections.
- Add a view-specific lower part:
  - Spec: a History list of changes whose spec deltas touch the capability, with active changes shown first as planned, then archived changes newest first, each with its operation counts. Clicking one opens that change.
  - Change: an Affected Specs list of the capabilities the change's deltas touch, with operation counts. Clicking one opens that spec.
  - Dashboard: a Projects list of the registered projects; choosing one switches to it immediately.
  - Settings: none.
- The panel can be collapsed and resized on desktop; its width and open state persist like the Explorer Pane.
- In the narrow layout, the panel opens as a temporary overlay from the right, closing when an entry is chosen.
- **BREAKING (UI)**: Settings drops its own left-side (or, in narrow widths, top) section navigation. Settings sections are navigated from the Outline Panel instead.

## Capabilities

### New Capabilities
- `outline-panel`: the right-side panel, how views publish outline entries, click-to-scroll, scroll-following highlight, collapse, resize, persistence, and the narrow overlay.
- `spec-change-relations`: the History list for a spec and the Affected Specs list for a change, derived from active and archived change spec deltas, and how their entries open the related tab.

### Modified Capabilities
- `resizable-layout`: the desktop layout gains a fourth, resizable pane on the right, with its own size limits while the Main Viewer keeps its minimum width; the narrow fallback gains the right overlay.
- `settings-view`: Settings section navigation moves from the view's own navigation into the Outline Panel; opening Settings at a section still scrolls to it.

## Impact

- Frontend: `AppLayout.svelte`, a new right-panel component, `layoutStore` (right-panel width and open state), `SpecViewer.svelte`, `ChangeViewer.svelte`, `Dashboard.svelte`, `SettingsView.svelte` (left navigation removed, its IntersectionObserver logic generalized), markdown heading ids in the Change viewer's spec delta list, a toggle control, and i18n messages for all locales.
- Server: `GET /api/specs/:name` returns the related changes for the capability, computed from the parsed active and archived changes. No new dependencies.
- No change to OpenSpec files on disk.
