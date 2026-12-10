## MODIFIED Requirements

### Requirement: Dashboard validation card follows existing card visual patterns
The Validation card SHALL follow the structure and icon treatment of the other Dashboard summary cards. Each summary card SHALL show its label above its value on the left and the part's colored icon on the right, at one shared height. The Validation card SHALL show its state as a colored badge instead of a large value. Summary cards SHALL NOT show a description line; the description SHALL be the card's tooltip.

#### Scenario: Dashboard summary cards render responsively
- **WHEN** the Dashboard summary card row renders at narrow or wide viewport sizes
- **THEN** the Validation card participates in the same responsive grid behavior as the other summary cards
- **AND** it remains readable without overlapping adjacent cards

#### Scenario: Validation card uses concise content
- **WHEN** the Validation card renders any supported state
- **THEN** the card shows a concise label and the state as a colored badge
- **AND** hovering the card shows the state's description as a tooltip

#### Scenario: Summary cards keep an even height
- **WHEN** the Dashboard renders the summary cards
- **THEN** all cards have the same height, including the Tasks card with its progress bar

## ADDED Requirements

### Requirement: Summary card columns follow the Dashboard width
The number of Dashboard summary card columns SHALL follow the width of the Dashboard itself rather than the window, so that labels are not cut off when side panels narrow it.

#### Scenario: Side panels narrow the Dashboard
- **WHEN** both side panels are open and the Dashboard is too narrow for five cards side by side
- **THEN** the Tasks card is left out and the other four cards share one row
- **AND** every label stays whole

#### Scenario: Dashboard too narrow for four cards
- **WHEN** the Dashboard is too narrow for four cards, such as on a tablet or half of a Full HD screen
- **THEN** the cards become one compact row of icon, label, and value that wraps like tags
- **AND** each entry keeps its part's colored icon, tooltip, and destination
