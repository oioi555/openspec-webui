## Why

Small layout faults show up in daily use. In Japanese, the Activity Bar tooltip for Projects breaks after every character and becomes a tall, narrow box; it is also the only Activity Bar tooltip that is translated, while the spec names it `Projects` like the other fixed labels. And in a project without nested capability ids, every Specs row keeps an empty expand column, so the list looks indented although the spec calls for no indentation. The Dashboard summary cards also carry a description line that wraps into several uneven lines in narrow columns, mostly repeating what the label says.

## What Changes

- Tooltips size to their text and wrap only past their maximum width, so short labels stay on one line in every locale.
- The Projects control in the Activity Bar uses the fixed `Projects` label like the other controls.
- The Specs panel leaves out the expand column when no capability id contains `/`.
- Dashboard summary cards drop their description line, which becomes each card's tooltip, and become compact: label and value on the left, the part's colored icon on the right, the Validation state as a badge, and columns that follow the Dashboard's width, leaving out the Tasks card when five cards do not fit and switching to one compact row when four do not fit.
- Cards, shells, dialogs, menus, and controls share one 4px corner radius; the Tasks card shows progress as a thin line along its bottom edge.
- The Activity Bar Dashboard icon shows the number of active changes, like the Validate icon shows failures.
- Dropdown menus are positioned against the window, so a menu near the Dashboard's edge is no longer cut off.
- Further small UI fixes found before the README screenshot is retaken are added to this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `activity-bar`: tooltips stay on one line and use the fixed `Projects` label, and the Dashboard icon shows the active change count.
- `specs-panel`: a flat list has no empty expand column.
- `dashboard-task-summary`: the Tasks card is left out when the Dashboard is too narrow for five cards.
- `shared-ui-parts`: one 4px radius, and dropdown menus that stay inside the window.
- `validation-dashboard-summary`: summary cards are compact, with the description as a tooltip and the Validation state as a badge.

## Impact

- Frontend only: the radius theme tokens in `app.css`, the shared dropdown menu content, the shared tooltip content, `ActivityBar.svelte`, `uiText.ts`, `specs-tree-panel.svelte`, and the summary cards in `Dashboard.svelte`, with their tests.
