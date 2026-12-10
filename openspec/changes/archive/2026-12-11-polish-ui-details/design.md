## Context

`tooltip-content.svelte` positions an absolute box next to its trigger with `max-w-xs`. Its width shrinks to the trigger's containing block, which on the Activity Bar is a 40px button. Latin labels cannot break inside a word and overflow on one line; Japanese can break after any character, so the box becomes one character wide. Only the Projects control uses a translated message (`projects_panel_title`); the others use `FIXED_LABELS`.

`specs-tree-panel.svelte` gives every row a `w-6` twistie column so that sibling icons line up when some siblings are folders. In a flat list no row ever has an expand control, so the column is only empty space.

## Goals / Non-Goals

**Goals:**
- Fix the two faults above, plus small fixes the operator reports before the README screenshot.

**Non-Goals:**
- Translating the other fixed labels or changing the Projects panel title.

## Decisions

### Size tooltips to their content

Add `w-max` to the shared tooltip content and keep `max-w-xs`: short labels stay on one line in every locale and long text still wraps at 20rem. This fixes every tooltip, not only the Activity Bar.

### Fixed `Projects` label in the Activity Bar

Add `FIXED_LABELS.common.projects` and use it for the Projects tooltip and accessible name, matching the spec and the other Activity Bar controls. The Projects panel title keeps its translated message.

### Omit the twistie column when the tree has no folders

Derive `hasFolders` from the tree (any top-level node with children) and render the twistie column only when it is true. Nested projects keep today's alignment.

### Summary card descriptions become tooltips

The five cards keep label, value, and icon; the Active Changes, Archive, Specs, and Validation description lines move to the card button's `title`. The Validation description carries the state and last run, so it stays reachable on hover and the panel it opens shows the details. A native `title` is enough here: the whole card is one button, and the shared tooltip is built for small icon triggers.

### Compact summary cards

Cards keep their colored icon boxes, which teach the OpenSpec parts across the app, but move them to the right of a label-over-value block, so a card is about as tall as two text lines. Values share one size, and the Tasks counts sit on its label line so its value is as short as the others; the Validation state is not a count, so it is a colored badge at the value's height rather than large text. The Tasks progress is a 2px line along the card's bottom edge, colored like its icon, so that card keeps the others' height and weight. The grid uses a container query on the Dashboard's width (five from 60rem; four without Tasks from 47.5rem; otherwise two by two) instead of viewport breakpoints, because the side panels, not the window, decide how much room the cards have. When five do not fit, the Tasks card is the one left out: the Active Changes list right below shows every change's tasks, and four cards avoid a lone card on a second row. Below four, on tablets or half of a Full HD screen, the cards would stack two by two, so the Dashboard shows one compact row of small icon, label, and value instead, which wraps like tags.

### One 4px radius through the theme tokens

Instead of editing every `rounded-*` class, `app.css` sets Tailwind's `--radius-md`, `--radius-lg`, `--radius-xl`, and `--radius-2xl` to 0.25rem. Cards had shrunk to two text lines, where 8px corners looked heavy and cut the ends of the Tasks edge line; one small radius also matches the calmer, denser style. `rounded-full` stays for pills and circles.

### Dropdown menus positioned against the window

The menu content was `absolute` inside its trigger, so inside the scrolling Dashboard it was clipped and widened the scroll area. It is now `fixed`, placed by a pure `placeMenu` function from the trigger's and the menu's rectangles: on the requested side unless only the other side fits, and shifted to stay 8px inside the window. It is placed again on resize and on any scroll, so it follows its trigger.

### Active change count on the Dashboard icon

The Validate icon already carries a failure count. The Dashboard icon gets the active change count in the info color, so work in progress shows without the Explorer or the summary cards; on the highlighted button its colors invert, so it stays readable without a ring.

## Risks / Trade-offs

- A `fixed` menu would be offset inside an ancestor with a CSS transform → no current menu sits in one.

- The Validation last-run time is no longer visible without hovering → the Validation panel shows it when opened.

- `w-max` could make a tooltip wider than before where text used to wrap early → `max-w-xs` still caps it.
