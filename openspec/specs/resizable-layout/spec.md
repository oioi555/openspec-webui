# resizable-layout Specification

## Purpose
Define the responsive three-pane shell that keeps the Activity Bar visible while adapting Explorer access across desktop and narrow layouts.

## Requirements

### Requirement: Multi-pane resizable layout
The system SHALL render a horizontal layout consisting of: Activity Bar (fixed width), Explorer Pane (resizable), Main Viewer (flex), and Outline Panel (resizable, on the right) when sufficient horizontal space exists. The Explorer Pane and the Outline Panel SHALL each be omitted from the layout while collapsed. The layout SHALL fill the full viewport height and width with no scrolling on the outer container.

#### Scenario: Full viewport layout
- **WHEN** the application loads
- **THEN** the multi-pane layout fills the entire viewport
- **AND** no outer scrollbar appears on the body element

#### Scenario: Main Viewer fills remaining space
- **WHEN** the Explorer Pane is set to 240px width and the Outline Panel is collapsed
- **THEN** the Main Viewer occupies the remaining viewport width minus the Activity Bar (48px) and Explorer Pane (240px)

#### Scenario: Main Viewer between Explorer and Outline Panel
- **WHEN** the Explorer Pane is 240px wide and the Outline Panel is open at 240px
- **THEN** the Main Viewer occupies the remaining viewport width minus the Activity Bar (48px), the Explorer Pane (240px), and the Outline Panel (240px)

### Requirement: Resizable pane divider
The system SHALL render a draggable divider between the Explorer Pane and the Main Viewer. Dragging the divider SHALL resize both panes. The divider SHALL provide visual feedback on hover and drag.

#### Scenario: Drag divider to resize
- **WHEN** the operator drags the pane divider to the right
- **THEN** the Explorer Pane width increases
- **AND** the Main Viewer width decreases accordingly

#### Scenario: Visual feedback on divider hover
- **WHEN** the operator hovers over the pane divider
- **THEN** the divider shows a visual highlight or cursor change indicating it is draggable

### Requirement: Pane size constraints
The Explorer Pane SHALL have a minimum width of 180px and a maximum width of 600px. The Main Viewer SHALL have a minimum width of 300px.

#### Scenario: Prevent Explorer Pane from becoming too narrow
- **WHEN** the operator drags the divider to attempt making the Explorer Pane narrower than 180px
- **THEN** the divider stops at 180px

#### Scenario: Prevent Explorer Pane from becoming too wide
- **WHEN** the operator drags the divider to attempt making the Explorer Pane wider than 600px
- **THEN** the divider stops at 600px

### Requirement: Narrow-width fallback keeps the Activity Bar visible
When the viewport width is below the desktop layout breakpoint, the system SHALL collapse the Explorer Pane and the Outline Panel from the persistent layout, keep the Activity Bar visible, and allow Explorer content to be opened temporarily from the `Home`, `Changes`, or `Specs` controls in the Activity Bar and Outline Panel content to be opened temporarily from its toggle control.

#### Scenario: Narrow layout hides the persistent Explorer Pane
- **WHEN** the viewport width becomes 960px or less
- **THEN** the persistent Explorer Pane is removed from the horizontal layout
- **AND** the Activity Bar remains visible at 48px width
- **AND** the Main Viewer fills the remaining width

#### Scenario: Narrow layout opens Explorer as temporary drawer
- **WHEN** the viewport width is 960px or less and the operator clicks the Home icon in the Activity Bar
- **THEN** the Explorer content opens in a temporary drawer or sheet
- **AND** the ACTIVE CHANGES section is expanded in that temporary surface
- **AND** closing the drawer returns the layout to Activity Bar + Main Viewer only

#### Scenario: Narrow layout hides the persistent Outline Panel
- **WHEN** the viewport width becomes 960px or less while the Outline Panel is open
- **THEN** the Outline Panel is removed from the horizontal layout
- **AND** its content stays reachable as a temporary overlay from the right edge
- **AND** the open state saved for the desktop layout is kept for when the viewport widens again

### Requirement: Layout uses shadcn-svelte Resizable component
The system SHALL use the shadcn-svelte `Resizable` component for the pane divider implementation in the persistent desktop layout, and a shadcn-svelte `Sheet` (or equivalent overlay surface) for temporary Explorer access in narrow mode.

#### Scenario: Resizable component integration
- **WHEN** the layout renders
- **THEN** the shadcn-svelte `Resizable` component is used for the Explorer/Main Viewer split
- **AND** the resize handle matches the shadcn-svelte styling

### Requirement: Outline Panel size constraints
The Outline Panel SHALL have a minimum width of 180px and a maximum width of 400px, resized by a draggable divider between it and the Main Viewer. The Main Viewer SHALL keep its 300px minimum width; when the open Explorer Pane and Outline Panel at their current widths leave less, the Outline Panel SHALL narrow toward its minimum before the Main Viewer goes below 300px.

#### Scenario: Prevent Outline Panel from becoming too narrow or too wide
- **WHEN** the operator drags the Outline Panel divider beyond 180px or 400px
- **THEN** the divider stops at that limit

#### Scenario: Outline Panel yields space first
- **WHEN** the viewport narrows while both side panes are open and the Main Viewer is at 300px
- **THEN** the Outline Panel narrows toward 180px
- **AND** the Main Viewer stays at least 300px wide
