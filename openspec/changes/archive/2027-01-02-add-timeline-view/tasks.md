# Tasks

Requires `order-archive-by-archive-date` to be implemented first (shared order of archived changes).

## 1. Data

- [x] 1.1 Parse `created` from a change's `.openspec.yaml` into `createdDate`, and verify with parser tests for a valid date, a quoted date, a missing file, a missing key, an invalid value, and invalid YAML
- [x] 1.2 Add `createdDate` and `specNames` to the change summaries on the server and in the frontend types, and verify with an integration test of `GET /api/changes` that includes a nested capability path

## 2. Calculation

- [x] 2.1 Add `timelineCore.ts` with day numbers, the axis range, month and day steps, and positions, and verify with unit tests that include a leap day, a year change, and the time zones `America/Los_Angeles` and `Asia/Tokyo`
- [x] 2.2 Add the `Specs` rows (order, line, grouped markers, first marker), and verify with unit tests for every scenario of that requirement
- [x] 2.3 Add the `Changes` rows (active first, shared archive order, missing or contradicting created dates) and the check whether a bar is outside the view, and verify with unit tests for every scenario of those requirements

## 3. View

- [x] 3.1 Add the `timeline` tab type, the Activity Bar control after Specs, and the tab and outline header icon, and verify with tests that it opens once, is highlighted only while active, keeps the Explorer preset, and that loading `/timeline` directly behaves like `/project-setup`
- [x] 3.2 Build the view with the sticky axis and name column, today's mark, the mode and scale switches, and the empty states, and verify in headless Chromium that names and axis stay visible while scrolling and that today is in view at first
- [x] 3.3 Draw `Specs` rows with markers that open a change or a list of changes, and verify in the browser that a single marker and a listed change open with the spec's delta in view
- [x] 3.4 Draw `Changes` rows with bars, dates, and the edge control, and verify in the browser that the edge control brings an old bar into view on the `Day` scale
- [x] 3.5 Keep mode, scales, and scroll position when returning to the tab and after a live refresh, and verify in the browser by archiving a change in a temporary project
- [x] 3.6 Add the texts in all seven languages and the fixed labels, and verify that the existing translation tests pass
- [x] 3.7 Add one line about the Timeline to the README feature list, and verify it matches the finished view

## 4. After the first look

- [x] 4.1 Toggle the Explorer by its open panel under every tab, and verify with unit tests and in the browser for Settings, Project Setup, and the Timeline
- [x] 4.2 Hide the Explorer under the Timeline and restore it afterwards, and verify with tests of the layout store for an Explorer that was open, closed, and opened on the Timeline
- [x] 4.3 Add the existing `Date` / `Name` sort button above the names with its own remembered choice per mode, and verify both orders with unit tests and in the browser after a reload
- [x] 4.4 Supply the outline with months, first letters, and counts, and verify in the browser that choosing an entry shows its first row and bar and that the current entry follows the scrolling
- [x] 4.5 Let the mouse drag the axis sideways, and verify with real mouse input in the browser that a drag from an empty spot and from a bar scrolls without opening anything, that a click still opens, and that rows do not move up or down
- [x] 4.6 Add render tests for the view (rows, markers, labels, sorting, empty states) and unit tests for dragging, and verify they pass in the time zones `Asia/Tokyo`, `America/Los_Angeles`, and `Pacific/Auckland`

## 5. Integration check

- [x] 5.1 In headless Chromium, go through both modes and scales with this repository in the light and the dark theme, in a wide and a narrow window, and by keyboard only, and verify the 3:1 contrast and that the console shows no errors
- [x] 5.2 Measure opening the Timeline and switching the scale with a generated project of 1,000 archived changes over three years, and verify each takes under half a second; if not, report the numbers and ask before adding virtualization
- [x] 5.3 In a copy of the repository, run `npm test`, the type check, and the build, and verify all pass without new warnings
- [x] 5.4 Run `openspec validate add-timeline-view --strict` and verify it passes

## Workflow follow-up

- Show the user the finished view before asking to archive.
- Commit and push together with `order-archive-by-archive-date`.
