# Proposal

## Why

The WebUI shows the past as lists: the Archive list, one change after another, and a History list for one spec at a time. Neither shows time itself: when a change was started and finished, what overlapped, when each spec first appeared, and how the focus of a project moved. OpenSpec already records what is needed (a created date, an archive date, and the specs each change touches), so a timeline can show it without any extra rule or setup in the project.

## What Changes

- Add a `Timeline` tab, opened from a new Activity Bar icon next to Specs. Time runs from left to right up to today.
- The tab has two modes:
  - `Specs` (shown first): one row per spec, with a line from the change that introduced it to today and a marker wherever archived changes touched it.
  - `Changes`: one row per change, with a bar from the day it was created to the day it was archived. The bars of active changes run to today.
- Each mode can show months or days. `Specs` starts with months and `Changes` with days.
- The `Date` / `Name` button known from the Explorer sorts the rows, and the choice is remembered in the browser.
- The axis can be dragged sideways with the mouse.
- The Outline Panel lists the months of the shown rows with their counts and jumps to them.
- The Explorer Pane is hidden while the Timeline is shown, because the Timeline has no Explorer panel, and returns when the operator leaves.
- Fix: an Explorer icon now closes its own open panel under the Settings and Project Setup tabs too. Until now a second click did nothing there.
- Markers and bars open the change, and names open the spec or change.
- Dates are whole days, as OpenSpec records them. The order within one day is the one the Archive list uses.

Not included: Git commits, times of day, editing or dragging, dependencies between changes, and new settings.

## Capabilities

### New Capabilities

- `timeline-view`: the Timeline tab, its two modes, its time axis, and how it opens specs and changes.

### Modified Capabilities

- `activity-bar`: a Timeline control is added after Specs, the Explorer Pane is hidden under the Timeline, and the Explorer icons toggle their panel under every tab.
- `explorer-pane`: under the Timeline, the Timeline control is highlighted while the Explorer Pane is collapsed.

## Impact

- Depends on `order-archive-by-archive-date` for the shared order of archived changes. Implement that change first.
- Server: change summaries (`GET /api/changes`) gain the created date and the names of the touched specs. Existing fields stay.
- Frontend: a new view and tab type, the Activity Bar, fixed labels, and new texts in all seven languages.
- README: one line in the feature list.
- No new dependency and no new setting.
