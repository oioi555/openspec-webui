# Design

## Context

See proposal.md for the motivation and specs/timeline-view/spec.md for the behavior.

- OpenSpec records two dates, both as local calendar days: `created` in a change's `.openspec.yaml`, and the archive date in the archived folder's name. In this repository 143 of 154 archived changes have `created`; the others are drawn on their archive date.
- The parser already reads `.openspec.yaml` into a change's other files, and already parses every spec delta. Change summaries carry `archivedDate` and only the number of deltas.
- `Project Setup` is a working example of a single tab opened from the Activity Bar (`tabs.svelte.ts`, `MainViewer.svelte`, `ActivityBar.svelte`, `TabBar.svelte`, `OutlinePanel.svelte`).
- Size of this repository: 154 archived changes, 52 specs, nine months. 134 of the 142 changes with both dates finished by the day after they were created.

## Goals / Non-Goals

**Goals:**

- Use only data that every standard OpenSpec project has.
- Keep the date and layout calculation in plain functions that can be tested without a browser.

**Non-Goals:**

- Special handling for hand-made data. Specs come from changes, and the CLI dates every archived folder; anything else is simply not drawn. An active change without `created` starts on the day of its `lastModified`.
- Git data or file times for archived changes. Commits match archives only when a team commits that way.
- Rows for specs that no longer exist, and markers for active changes in `Specs` mode. `Changes` mode shows active changes.
- Remembering the mode or scale after a reload.

## Decisions

**Extend the change summaries instead of adding an endpoint.** `ChangeSummary` gains `createdDate: string | null` and `specNames: string[]`. The frontend already loads the summaries and refreshes them live, so the Timeline gets live refresh and project switching without new code. Alternative: `GET /api/timeline`. Rejected, because it would repeat loading, refresh, and project handling for two small fields.

**Read `created` from the file content the parser already has.** No extra file access, which matters for projects on slow drives. Only a valid `YYYY-MM-DD` value counts. Invalid YAML or another value gives `null` and no warning, because the date is optional.

**Calculate with whole days.** A day becomes a day number through `Date.UTC(y, m - 1, d)`, so daylight saving and time zones cannot shift a bar. Today is the local day of the browser. This logic lives in `frontend/src/lib/timelineCore.ts` with rows, ranges, grouping by month or day, and positions.

**Draw with HTML and CSS, not a chart library or SVG.** Markers and bars are real buttons at calculated positions, so keyboard use, focus, tooltips, and theme colours work as elsewhere. Grid lines are a repeating background, not one element per cell. One scroll area with a sticky header row and a sticky name column keeps both in view without synchronizing two scroll areas. Alternative: a Gantt library. Rejected, because it adds a dependency for boxes on a line and does not cover `Specs` mode.

**No list virtualization.** About 200 rows with a few elements each is small. With 1,000 archived changes over three years, opening `Changes` first took about 0.75 seconds. Putting the classes together once and letting the browser skip rows out of view (`content-visibility`) brought every step to under 0.4 seconds, so virtualization is not needed. Spec rows do not use `content-visibility`, because it would move the menus of their markers.

**The month scale adapts to the view.** With a fixed month width, ten months were slightly wider than a normal window, so the first markers were hidden at the start. A month now takes between 48 and 180 pixels, whatever makes the history fit. Days have a fixed width.

**One marker per month or day.** In April 2026 alone, 14 changes touched `explorer-pane`, which would be an unreadable pile of dots. A marker with a number, which opens a menu (the existing dropdown menu), stays readable. The first marker has a different shape, not only a different colour.

**The edge control exists because of the row order.** With the newest change on top and today in view, scrolling down on the `Day` scale would show rows whose bars are all further left. The control and the dates in the name column keep these rows useful. It needs only the scroll position and the width of the view.

**Full width.** The other views are centred with a maximum width. The Timeline uses the whole Main Viewer and its own scroll area, because the axis needs the room.

**Colours and icon.** Spec lines use the spec colour, active bars the active-change colour, and archived bars the archive colour, the same as the icon boxes elsewhere. The Activity Bar and the tab use `ChartGantt` from `@lucide/svelte`.

**The Explorer is hidden by rule, not by changing the saved setting.** Whether the Explorer counts as collapsed depends on the active tab: under the Timeline it is hidden unless the operator opened it there. The saved open or closed state is untouched, so leaving the Timeline or reloading restores it without bookkeeping. Opening the Explorer on the Timeline is a wish to have it open and is saved; closing it there is not.

**Toggle by the open panel, not by the highlighted icon.** Settings, Project Setup, and the Timeline take the highlight, so comparing with it made a second click on an Explorer icon do nothing. Comparing with the panel the Explorer shows fixes all three tabs. Settings and Project Setup keep their highlight; under the Timeline the icon of an open panel is highlighted, because the Timeline icon sits in the same group.

**Reuse the existing sort button and its two orders.** A first version had a menu with three orders per mode. It looked and worked unlike every other list in the app, so the Timeline uses the same `Date` / `Name` button and the same remembered preferences. The cost is that specs cannot be sorted by their last change.

**Dragging moves sideways only.** The mouse wheel already scrolls the rows, and moving both ways at once makes the rows jitter during a sideways drag. A press becomes a drag after 4 pixels, which keeps clicks on bars and markers working, and the click that ends a drag is swallowed. Touch and pen keep their native scrolling.

**The outline uses the rows' order.** The groups are the runs of equal months or first letters in the shown order, so the outline always matches the rows from top to bottom. The outline store now accepts a scroll area inside the Main Viewer and uses the innermost one, with `scroll-padding-top` as the height covered by the sticky axis.

**State.** Mode, scales, and scroll position are kept in the tab's viewer state, which ends when the tab is closed. The sorting is a remembered preference like every other sort choice.

## Risks / Trade-offs

- [In projects that finish changes within a day, most bars in `Changes` are one day wide] → `Specs` is shown first, and its lines are long in any project.
- [A project with few changes has an almost empty Timeline] → The axis starts at the first date, so a short history fills the width it needs, and an empty project shows an empty state.
- [Very long histories make the `Day` scale wide] → The `Month` scale gives the overview, and elements are created only for dates that have something.
- [Seven languages need new texts] → Mode, scale, and tab names are fixed English labels as elsewhere. Only sentences are translated.
