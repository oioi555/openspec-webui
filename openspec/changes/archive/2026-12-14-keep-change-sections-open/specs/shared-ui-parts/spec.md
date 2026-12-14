## MODIFIED Requirements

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
