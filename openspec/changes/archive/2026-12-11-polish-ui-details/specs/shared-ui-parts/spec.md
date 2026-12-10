## MODIFIED Requirements

### Requirement: Shared surfaces follow solid radius hierarchy
The system SHALL use one small corner radius of 4px for cards, section shells, dialogs, menus, and controls, and SHALL keep fully rounded shapes only where the component's semantic role requires a pill or circle. Dense list, dashboard, and settings surfaces SHALL prefer border separators, background hover states, and focus outlines over hover translation and stacked shadows.

#### Scenario: Inner surfaces covered by the radius hierarchy
- **WHEN** inner list rows, dashboard items, settings controls, callouts, option cards, inset values, badges, chips, or icon boxes render
- **THEN** they avoid excessive pill or large-rounded treatment unless their semantic role explicitly requires it

#### Scenario: Inner dashboard items render as solid rows
- **WHEN** the Dashboard renders Active Changes or Recent Activity inside an outer section shell
- **THEN** each item appears as a solid row, restrained list tile, or small-radius bounded task card rather than a large rounded floating card
- **AND** row boundaries remain clear through borders, separators, spacing, or background state
- **AND** the item remains visibly interactive on hover and focus

#### Scenario: Summary cards use restrained rounding
- **WHEN** the Dashboard renders top-level summary cards
- **THEN** the cards use a calmer radius and hover treatment than dense nested cards
- **AND** activating a summary card still focuses the same Explorer/Dashboard destination as before

#### Scenario: Badges and icon boxes avoid unnecessary pill styling
- **WHEN** badges, chips, or icon boxes appear inside dense dashboard or list rows
- **THEN** they use compact radius appropriate to labels and icons
- **AND** they do not create a visually dominant pill-heavy appearance unless the component's semantic role requires a pill

#### Scenario: Callouts use inner-surface radius
- **WHEN** a `Callout` renders inside a major shell or settings section
- **THEN** it uses the same small radius as the surrounding shell
- **AND** its semantic state remains clear through border, background, and text color

#### Scenario: Settings option cards avoid playful nested rounding
- **WHEN** the Settings page renders option cards for theme or workflow choices
- **THEN** the option card uses restrained card radius
- **AND** its icon container is not circular by default
- **AND** hover feedback uses grounded color or border changes rather than scale or shadow emphasis

#### Scenario: Settings grouped controls use medium or small radius
- **WHEN** the Settings page renders navigation buttons, grouped command/validation controls, preview-tab rows, or inline command containers
- **THEN** those inner settings surfaces use the shared small radius, which is also the medium radius

#### Scenario: Solid hover state replaces floaty nested-card motion
- **WHEN** the operator hovers or focuses an interactive row inside a dense section
- **THEN** the row communicates interactivity through background, border, or focus styling
- **AND** it does not rely on vertical translation or increased shadow as the primary affordance

#### Scenario: Existing behavior remains unchanged
- **WHEN** surface radius and hover styling are updated
- **THEN** navigation, context menus, command shortcuts, sorting, validation indicators, progress display, and localization behavior remain unchanged

#### Scenario: One radius across pages
- **WHEN** the Dashboard, a change, a spec, or Settings renders
- **THEN** its cards, shells, buttons, and inputs share the 4px radius
- **AND** a progress line along a card's bottom edge is not cut off by the corners

## ADDED Requirements

### Requirement: Dropdown menus stay inside the window
A dropdown menu SHALL be positioned against the window rather than inside its scrolling container. It SHALL open on the requested side of its trigger, flip to the other side when it does not fit, and shift horizontally to stay inside the window, so that no container clips it or gains a scrollbar for it.

#### Scenario: Menu near the right edge of the Dashboard
- **WHEN** the operator opens a command menu whose trigger sits at the right edge of the Dashboard
- **THEN** the whole menu is visible, shifted left to stay inside the window
- **AND** the Dashboard does not gain a horizontal scrollbar

#### Scenario: Menu near the bottom of the window
- **WHEN** a menu does not fit below its trigger but fits above it
- **THEN** it opens above the trigger
