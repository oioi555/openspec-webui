# Tasks

## 1. Server: spec relations

- [x] 1.1 Add a pure function that builds `relatedChanges` for a capability from parsed active and archived changes (exact path match, planned-then-archived ordering, non-zero operation counts, date prefix split into `archivedDate` and `displayName`) and verify unit tests cover ordering, nested-path exclusion, and counts
- [x] 1.2 Return `relatedChanges` from `GET /api/specs/:name`, add the field to the shared and frontend types, and verify a server integration test against the fixture project

## 2. Layout and outline store

- [x] 2.1 Extend `layoutStore` with `outlineWidth` (180–400px) and `outlineCollapsed`, persisted in `openspec-layout` with defaults when absent, plus Outline overlay open state for the narrow layout, and verify `layout` unit tests for load, clamp, and persistence
- [x] 2.2 Add `outlineStore` (entries keyed by tab id, related section, current entry) and a pure current-entry function ("last heading at or above the top, else first") and verify unit tests including tab-id mismatch and top-of-document cases
- [x] 2.3 Expose the Main Viewer scroll container and add the shared scroll-tracking and click-to-scroll helper, and verify the helper's unit tests with mocked offsets
- [x] 2.4 Add the `OutlinePanel` component (indented entries, current mark, empty state, related slot) and add it to `AppLayout` as a resizable right pane with the Main Viewer 300px floor; add the right `Sheet` for the narrow layout and the tab bar toggle, and verify component tests for toggle, empty state, and overlay closing on selection
- [x] 2.5 Add i18n messages for the panel, toggle, empty states, and relation labels to all locales under `frontend/messages/` and verify the message check in `npm test` passes

## 3. Views publish outlines

- [x] 3.1 Spec viewer: publish `h2`/`h3` entries from the rendered spec and verify a test that scenario headings are excluded
- [x] 3.2 Add an optional heading id prefix to `renderMarkdown`, keep fragment links inside prefixed content working, and verify `markdown` and `markdownLinks` tests for duplicate headings across two deltas
- [x] 3.3 Change viewer: publish the shown file's headings, and for the spec delta list publish capability entries with their requirement entries using prefixed ids; verify tests for file switches and same-named requirements in two capabilities
- [x] 3.4 Dashboard: mark each card with `data-outline-id` and publish card entries, and verify a dashboard test lists cards in display order
- [x] 3.5 Settings: remove the in-view `<aside>` navigation and inner scroll container, publish section entries, and route `initialSection`/`requestKey` scrolling through the shared helper; verify existing settings tab tests still pass and a new test that opening at Validation marks it current

## 4. Relations UI

- [x] 4.1 Spec History section: render planned and archived groups with dates and operation counts, reload on spec and change refresh triggers, and verify component tests for grouping, empty state, and archive moving an entry
- [x] 4.2 Change Affected Specs section: derive entries from `specDeltas` sorted by path with counts and a new-capability mark from the spec catalog, and verify component tests for sorting, empty state, and the new mark
- [x] 4.3 Entry navigation: History opens the change with `focusDelta` viewer state that selects the Specs group and scrolls to the capability; Affected Specs opens the Spec tab or, for a new capability, scrolls to its delta; verify tests for each path

## 6. Dashboard outline detail and Projects

- [x] 6.1 Give the planning context subsections ids and list the shown ones below the planning context entry, and verify `outlineEntries` tests for shown and hidden subsections
- [x] 6.2 Add a Projects related section for the Dashboard (registered projects by last opened, label and path, active marked, one-click switch through the project store, active choice ignored), and verify tests for ordering and the switch wiring

## 5. Integration checks

- [x] 5.1 Run `npm test` and the frontend type check and verify both pass
- [x] 5.2 In the running dev server, check desktop and narrow (<=960px) layouts for each tab type: entries, scroll highlight, collapse/resize persistence across reload, and overlay closing; verify by observation and record any issues
- [x] 5.3 Update README feature notes for the new panel, and verify the README matches it
- [x] 5.4 Run `openspec validate add-outline-panel --strict` and verify it passes

## Workflow follow-up

- Ask before archiving; archive and commit together after review.
