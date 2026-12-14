# shared-ui-parts Specification

## Purpose
Define reusable shared UI primitives that standardize state presentation, command affordances, section headers, and tab navigation across the application.

## Requirements

### Requirement: ErrorBanner component
The system SHALL provide an `ErrorBanner` component in `$lib/components/ui/error-banner/` that renders a styled error container. The component SHALL accept an `error` message string prop and an optional `onRetry` callback prop. When `onRetry` is provided, the component SHALL render a retry button whose label is localized for the active locale.

#### Scenario: Render error message without retry
- **WHEN** an ErrorBanner is rendered with `error="Failed to load"`
- **THEN** it displays the error text in a bordered container with danger styling
- **AND** no retry button is shown

#### Scenario: Render error message with localized retry button
- **WHEN** an ErrorBanner is rendered with `error="Network error"` and `onRetry={handleRetry}`
- **THEN** it displays the error text in a bordered container
- **AND** a retry button with localized copy is shown
- **AND** clicking the retry button calls `onRetry`

### Requirement: LoadingState component
The system SHALL provide a `LoadingState` component in `$lib/components/shared/loading-state/` that renders a centered loading indicator with a configurable height. The loading label SHALL use a fixed English label (`Loading...`) from `$lib/uiText` rather than a localized message.

#### Scenario: Render default loading state
- **WHEN** a LoadingState is rendered without props
- **THEN** it displays a centered English loading message with muted foreground color
- **AND** the container height defaults to `h-64`

#### Scenario: Render loading state with custom height
- **WHEN** a LoadingState is rendered with `height="h-48"`
- **THEN** the container uses the specified height class

### Requirement: EmptyState component
The system SHALL provide an `EmptyState` component in `$lib/components/ui/empty-state/` that renders a centered empty placeholder message with an optional icon.

#### Scenario: Render empty state message
- **WHEN** an EmptyState is rendered with `message="No active changes"`
- **THEN** it displays the message centered with muted foreground color

#### Scenario: Render empty state with icon
- **WHEN** an EmptyState is rendered with `message="No specs found"` and `icon={FileText}`
- **THEN** it displays the icon above the message

### Requirement: IconBox component
The system SHALL provide an `IconBox` component in `$lib/components/ui/icon-box/` that renders a colored icon inside a rounded background box. The component SHALL accept `size` (`"sm"` | `"md"` | `"lg"`), `variant` (`"info"` | `"success"` | `"muted"` | `"warning"` | `"danger"`), and `icon` (Svelte component) props.

#### Scenario: Render info icon box
- **WHEN** an IconBox is rendered with `size="md"` and `variant="info"` and `icon={FileText}`
- **THEN** it renders a rounded box with info background color containing the FileText icon

#### Scenario: Render small success icon box
- **WHEN** an IconBox is rendered with `size="sm"` and `variant="success"` and `icon={FileText}`
- **THEN** it renders a small rounded box with success background color

### Requirement: Callout component
The system SHALL provide a `Callout` component in `$lib/components/ui/callout/` that renders a styled callout box. The component SHALL accept `variant` (`"info"` | `"warning"` | `"error"`) and render children as content.

#### Scenario: Render info callout
- **WHEN** a Callout is rendered with `variant="info"`
- **THEN** it renders a bordered container with info background and text colors

#### Scenario: Render warning callout
- **WHEN** a Callout is rendered with `variant="warning"`
- **THEN** it renders a bordered container with warning background and text colors

### Requirement: DialogHeader component
The system SHALL provide a `DialogHeader` component in `$lib/components/ui/dialog-header/` that renders a panel header with optional icon, title, description, and close button. The component SHALL accept `icon`, `title`, `description`, and `onClose` props.

#### Scenario: Render dialog header with all props
- **WHEN** a DialogHeader is rendered with `icon={Settings}`, `title="Settings"`, and `onClose={closeFn}`
- **THEN** it renders the icon, title text, and a close (X) button that calls `onClose`

#### Scenario: Render dialog header without icon
- **WHEN** a DialogHeader is rendered with only `title="Search"` and `onClose={closeFn}`
- **THEN** it renders the title and close button without an icon

### Requirement: ExplorerSection component
The system SHALL provide an `ExplorerSection` component in `$lib/components/shared/explorer-section/` rendering a section with header, content area, and the props listed below. The header SHALL display the icon, the title in uppercase tracking-wider text, a count badge, and a collapsed/expanded chevron, except that `collapsible={false}` keeps the section open with no chevron. With `emptyMessage` set and no child content, it SHALL render an `EmptyState` instead of the children.

#### Scenario: Accept section props
- **WHEN** an ExplorerSection is used
- **THEN** it accepts `title` (string), `count` (number), `open` (boolean), `focused` (boolean, optional), `onToggle` (callback), an optional `icon`, an optional `headerExtra` slot, `emptyMessage` (string, optional), `emptyIcon` (Component, optional), `collapsible` (boolean, optional, default `true`), and a default slot for content

#### Scenario: Render expanded section
- **WHEN** an ExplorerSection is rendered with `title="ACTIVE CHANGES"`, `count={3}`, and `open={true}`
- **THEN** the section header shows the icon, title in uppercase tracking-wider text, count badge with "3", and a down chevron
- **AND** the content area is visible

#### Scenario: Render collapsed section
- **WHEN** an ExplorerSection is rendered with `title="ARCHIVE"`, `count={5}`, and `open={false}`
- **THEN** the section header shows the title, count badge with "5", and a right chevron
- **AND** the content area is hidden

#### Scenario: Toggle section
- **WHEN** the operator clicks the section header
- **THEN** `onToggle` is called

#### Scenario: Render header extra content
- **WHEN** an ExplorerSection is rendered with `headerExtra` content
- **THEN** the extra content appears beneath the main header row and above the collapsible content area

#### Scenario: Render focused section styling
- **WHEN** an ExplorerSection is rendered with `focused={true}`
- **THEN** the section container shows the current focused-section ring styling

#### Scenario: Render empty state when emptyMessage provided and no items
- **WHEN** an ExplorerSection is rendered with `emptyMessage="No active changes"`, `emptyIcon={SquarePen}`, and `open={true}` with no children rendered
- **THEN** the section body shows an EmptyState with the provided message and icon
- **AND** no children content area is rendered

#### Scenario: Render children when items exist even with emptyMessage
- **WHEN** an ExplorerSection is rendered with `emptyMessage="No active changes"` and children snippet produces content
- **THEN** the section body shows the children content
- **AND** no EmptyState is rendered

#### Scenario: Render an always-open section
- **WHEN** an ExplorerSection is rendered with `title="ARCHIVE"`, `count={5}`, and `collapsible={false}`
- **THEN** the section header shows the icon, title, and count badge with "5", with no chevron or collapse button
- **AND** the content area is visible
- **AND** clicking the header does not hide the content area

### Requirement: CommandChip component
The system SHALL provide a `CommandChip` component in `$lib/components/shared/command-chip/` that renders a compact, emphasized command shortcut control. The component SHALL accept `label` (string), optional `title` (string), and optional `icon` (Svelte component) props, and SHALL forward standard button attributes and click handling. The component SHALL be visually distinct from standard Button variants by using a compact pill-style shape and command-emphasis styling.

#### Scenario: Render command chip with icon
- **WHEN** a CommandChip is rendered with `label="propose"` and `icon={Clipboard}`
- **THEN** it renders a compact pill-style control with the icon and label

#### Scenario: Render emphasized compact styling
- **WHEN** a CommandChip is rendered next to a standard action button
- **THEN** it uses a smaller visual height and denser spacing than the standard button
- **AND** it keeps command-emphasis colors instead of inheriting the default Button look

### Requirement: UnderlineTabs component
The system SHALL provide an `UnderlineTabs` component in `$lib/components/ui/underline-tabs/` that renders an underline-style tab navigation. The component SHALL accept `tabs` (array of `{ id, label, badge? }`), `activeId` (string), and `onSelect` (callback) props. The active tab SHALL show a primary-colored bottom border; inactive tabs SHALL show a transparent border that becomes visible on hover.

#### Scenario: Render tabs with active state
- **WHEN** UnderlineTabs is rendered with `tabs=[{id:"spec",label:"Specification"},{id:"design",label:"Design"}]` and `activeId="spec"`
- **THEN** the "Specification" tab shows a primary bottom border
- **AND** the "Design" tab shows a transparent bottom border

#### Scenario: Switch active tab
- **WHEN** the operator clicks the "Design" tab
- **THEN** `onSelect` is called with `"design"`

#### Scenario: Render tab badge counts
- **WHEN** UnderlineTabs is rendered with `tabs=[{id:"files",label:"Files",badge:3}]`
- **THEN** the "Files" tab renders the badge count inline next to the label without requiring feature-specific badge markup

### Requirement: TaskProgress removed in favor of shadcn Progress
The system SHALL NOT provide a custom `TaskProgress` component. All call sites SHALL use the shared `<Progress>` component from `$lib/components/ui/progress/` directly, passing `value={progress.percentage}`. The `size` prop SHALL be handled via standard CSS classes (`h-2` for compact, default height otherwise).

#### Scenario: Progress bar renders with percentage
- **WHEN** a change's task progress is displayed
- **THEN** it uses `<Progress value={progress.percentage} />` from `$lib/components/ui/progress/`
- **AND** no custom `TaskProgress` component exists in `frontend/src/components/`

#### Scenario: Compact progress bar in ExplorerPane
- **WHEN** the ExplorerPane renders a change's progress
- **THEN** it uses `<Progress value={progress.percentage} class="h-2" />` for a compact variant

### Requirement: ItemContextMenu shared component
The system SHALL provide an `ItemContextMenu` component in `$lib/components/shared/item-context-menu/` as part of the shared UI parts. The component SHALL be importable via `$lib/components/shared/item-context-menu`.

#### Scenario: Import ItemContextMenu
- **WHEN** a component imports from `$lib/components/shared/item-context-menu`
- **THEN** the `ItemContextMenu` component is available for use

### Requirement: Shared item context menu definitions
The system SHALL provide a shared helper in `$lib/itemContextMenu.ts` that builds consistent menu item definitions for `active-change`, `archived-change`, and `spec` items from their kind and required callbacks.

#### Scenario: Build change context menu items
- **WHEN** a consumer builds menu items for an `active-change` or `archived-change` with a name and an open callback
- **THEN** the resulting menu contains `Open in New Tab` and `Copy Name`

#### Scenario: Build spec context menu items
- **WHEN** a consumer builds menu items for a `spec` with a name, an open callback, and a search callback
- **THEN** the resulting menu contains `Open in New Tab`, `Copy Name`, and `Search Related Changes`

### Requirement: Clipboard copy utility
The system SHALL provide a `copyToClipboard` function in `$lib/utils.ts` that accepts a text string and a label, copies the text to the system clipboard, and shows a success or error toast notification. Some components (e.g., TabBar) MAY implement their own inline clipboard logic rather than importing the shared utility.

#### Scenario: Copy text to clipboard successfully
- **WHEN** `copyToClipboard("my-change", "Change name")` is called
- **THEN** the text "my-change" is written to the system clipboard
- **AND** a success toast is shown using the provided label

#### Scenario: Copy fails gracefully
- **WHEN** the clipboard API fails
- **THEN** an error toast is shown

#### Scenario: Components may duplicate clipboard logic
- **WHEN** a component like TabBar needs clipboard functionality
- **THEN** it MAY implement its own inline `copyToClipboard` function
- **AND** this is an accepted divergence from the shared utility pattern

### Requirement: Card surface primitives
The system SHALL provide reusable Card primitives in `$lib/components/ui/card/`, as listed in the import scenario. Shared Card surfaces SHALL compose these primitives directly or through thin wrappers instead of duplicating card markup. Peer Dashboard `SurfaceCard` wrappers SHALL share one default shadow weight unless a capability-specific requirement explicitly needs stronger elevation. Card and surface primitives SHALL support a restrained radius hierarchy without stacked card-in-card chrome.

#### Scenario: Import Card primitives from shared UI
- **WHEN** a feature component imports from `$lib/components/ui/card/`
- **THEN** `Root`, `Header`, `Title`, `Description`, `Content`, and `Footer` are available
- **AND** they can be composed into a bordered card surface with shared card styling

#### Scenario: Base Card uses restrained outer-shell radius
- **WHEN** the base Card root renders without a local radius override
- **THEN** it uses the restrained outer-shell radius level
- **AND** it does not default to an extra-large rounded treatment that conflicts with the solid surface hierarchy

#### Scenario: Shared wrapper builds on Card primitives
- **WHEN** a reusable feature-neutral card wrapper is added under `$lib/components/shared/`
- **THEN** it composes the shared Card primitives or their class pattern
- **AND** it does not reintroduce a separate feature-local card foundation

#### Scenario: Render dashboard section surfaces consistently
- **WHEN** the Dashboard renders peer section panels such as Active Changes and Recent Activity
- **THEN** their shared `SurfaceCard` wrappers use the same default shadow weight
- **AND** no section appears more elevated solely because of a local shadow mismatch, unless a capability-specific requirement explicitly requires stronger elevation

#### Scenario: Preserve outer shell grouping while reducing nested radius
- **WHEN** a major Dashboard or viewer section uses a shared surface wrapper as an outer shell
- **THEN** the shell may retain modest rounding to communicate grouping
- **AND** nested interactive rows or list items inside that shell can use smaller radius or no visible radius
- **AND** the resulting composition does not stack multiple large rounded containers inside each other

#### Scenario: Preserve compound task item boundaries
- **WHEN** a Dashboard Active Changes item contains both a main row and a `Next Step` sub-row whose separator must remain visually distinct from item boundaries
- **THEN** the item may render as a small-radius bounded task card with modest spacing from adjacent items
- **AND** the `Next Step` sub-row uses a weaker internal separator or subtle background so it reads as part of the same change item
- **AND** the item does not use large-radius floating-card styling or shadow-heavy hover treatment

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

### Requirement: Shared entity visual semantics
The system SHALL provide shared entity visual semantics for `spec`, `active-change`, `archived-change`, `project`, and `unknown` entities. The shared semantics SHALL define the canonical icon, display label, icon-box tone, badge tone, and muted/background treatment for each entity kind. Components that render these entity kinds SHALL consume the shared semantics instead of defining local icon or tone mappings.

#### Scenario: Render spec entity consistently
- **WHEN** any UI surface renders a `spec` entity using the shared semantics
- **THEN** it uses the canonical spec label, icon, and success-oriented visual tone

#### Scenario: Render active and archived changes distinctly
- **WHEN** any UI surface renders an `active-change` or `archived-change` entity using the shared semantics
- **THEN** the active change uses the canonical active-change icon and tone
- **AND** the archived change uses the canonical archive icon and muted archive treatment

#### Scenario: Avoid local entity icon mappings
- **WHEN** a dashboard list, tab label, change viewer header, search result, validation result, or explorer item needs entity kind presentation
- **THEN** it derives the icon and tone from the shared entity semantics
- **AND** it does not maintain an equivalent local kind-to-icon mapping

### Requirement: Shared entity type indicator
The system SHALL provide a reusable entity type indicator that renders shared entity semantics in density-appropriate formats such as icon-box, badge, or minimal inline presentation. Explorer/sidebar list contexts SHALL prefer icon-box presentation over text badges so entity kind is communicated by icon and color without consuming horizontal label space. The indicator SHALL preserve accessible text for the entity kind even when the visual format is icon-forward.

#### Scenario: Render compact type indicator in a list row
- **WHEN** a compact Explorer-style row renders an entity type indicator
- **THEN** the indicator can render as a compact icon box using shared entity semantics
- **AND** the row remains scannable without requiring a text badge for every entity type

#### Scenario: Render dashboard type indicator
- **WHEN** a dashboard card or activity item renders an entity type indicator
- **THEN** the indicator can use the icon-box format with the same canonical icon and tone as compact contexts

### Requirement: Shared validation severity semantics
The system SHALL provide shared validation severity semantics for error, warning, and info issue levels. The shared semantics SHALL define the canonical icon, label, icon-box tone, and badge tone for each severity. Components that render validation issue severity SHALL consume the shared semantics instead of defining local severity-to-variant functions.

#### Scenario: Render validation error severity
- **WHEN** a validation issue with error severity is rendered
- **THEN** it uses the shared error severity icon, label, and destructive or danger visual tone

#### Scenario: Render validation warning severity
- **WHEN** a validation issue with warning severity is rendered
- **THEN** it uses the shared warning severity icon, label, and warning visual tone

#### Scenario: Render validation info severity
- **WHEN** a validation issue with info severity is rendered
- **THEN** it uses the shared info severity icon, label, and neutral or informational visual tone

### Requirement: Shared validation status semantics
The system SHALL provide shared validation status semantics for target and result states including not-run, passed, failed, warning, stale, unknown, and info. The shared semantics SHALL define each state's canonical label, icon, icon-box tone, and badge tone. Components rendering validation status SHALL consume them instead of local icon or badge mappings. The status indicator SHALL also support a compact icon-only `minimal` format for list rows.

#### Scenario: Render inline validation target status
- **WHEN** an inline validation target status renders a passed, failed, warning, stale, not-run, or unknown state
- **THEN** it uses the shared validation status semantics for icon, label, and tone

#### Scenario: Render validation panel result status
- **WHEN** the Validation panel renders the latest passed or failed result status
- **THEN** it uses the same status semantics as inline validation status surfaces

#### Scenario: Render icon-only minimal validation status
- **WHEN** a compact Explorer-style row renders `StatusIndicator` with `format="minimal"` for a validation state such as `warning`, `failed`, `info`, or `passed`
- **THEN** the indicator renders only the shared status icon with the corresponding status color treatment
- **AND** it does not render badge chrome or a visible label
- **AND** the status remains accessible through an accessible label or tooltip

#### Scenario: Preserve other validation indicator densities
- **WHEN** another surface renders `StatusIndicator` with `format="badge"` or `format="icon-box"`
- **THEN** those formats continue to use the same shared validation status semantics
- **AND** the compact icon-only behavior remains specific to the `minimal` format

### Requirement: Shared validation status supports info state
The system SHALL provide shared validation status semantics for file-level `info` status in addition to not-run, passed, failed, warning, stale, and unknown. The `info` status SHALL use an informational icon and visual tone distinct from warning and failed states.

#### Scenario: Render info file status
- **WHEN** a validation target has only informational issues
- **THEN** shared validation status semantics provide an `info` label, icon, and informational tone
- **AND** warning and failed visual tones are not used for that target status

#### Scenario: Preserve issue severity semantics
- **WHEN** an individual validation issue has `INFO` severity
- **THEN** shared issue severity semantics continue to render it as issue-level `INFO`
- **AND** file-level `info` status remains a separate semantic concept

### Requirement: Badge component supports informational status tone
The system SHALL provide an `info` variant in `$lib/components/ui/badge/` for shared status and severity indicators that need an informational tone distinct from `secondary`, `warning`, and `destructive`.

#### Scenario: Render informational badge tone
- **WHEN** a shared status or severity surface renders `<Badge variant="info">`
- **THEN** the badge uses the informational palette rather than the muted secondary palette

#### Scenario: Shared validation indicators reuse informational badge tone
- **WHEN** shared validation status or severity semantics render file-level or issue-level `info` in badge format
- **THEN** they can use the shared Badge `info` variant without local one-off classes

### Requirement: Shared task progress icon semantics
The system SHALL provide shared task-progress icon semantics for summary surfaces that represent aggregate task completion. The shared semantics SHALL define the canonical `IconBox` tone for zero-task, incomplete-task, and complete-task states so task summary icons do not rely on local hardcoded variants.

#### Scenario: Render zero-task summary icon
- **WHEN** a task summary surface renders aggregate progress with `total = 0`
- **THEN** the shared task-progress icon semantics return a muted or subdued neutral `IconBox` tone

#### Scenario: Render incomplete-task summary icon
- **WHEN** a task summary surface renders aggregate progress with `total > 0` and `done < total`
- **THEN** the shared task-progress icon semantics return a warning `IconBox` tone

#### Scenario: Render complete-task summary icon
- **WHEN** a task summary surface renders aggregate progress with `total > 0` and `done = total`
- **THEN** the shared task-progress icon semantics return a success `IconBox` tone

### Requirement: Dropdown menus stay inside the window
A dropdown menu SHALL be positioned against the window rather than inside its scrolling container. It SHALL open on the requested side of its trigger, flip to the other side when it does not fit, and shift horizontally to stay inside the window, so that no container clips it or gains a scrollbar for it.

#### Scenario: Menu near the right edge of the Dashboard
- **WHEN** the operator opens a command menu whose trigger sits at the right edge of the Dashboard
- **THEN** the whole menu is visible, shifted left to stay inside the window
- **AND** the Dashboard does not gain a horizontal scrollbar

#### Scenario: Menu near the bottom of the window
- **WHEN** a menu does not fit below its trigger but fits above it
- **THEN** it opens above the trigger
