# Spec Delta

## MODIFIED Requirements

### Requirement: Activity Bar selection applies explorer focus presets
The system SHALL synchronize Activity Bar selection with Explorer Pane expansion presets: Home SHALL expand both ACTIVE CHANGES and ARCHIVE, Archive SHALL expand ARCHIVE and collapse ACTIVE CHANGES, and Projects, Specs, Search, and Validate SHALL show the Projects, Specs, Search, and Validation panels. Manual section toggles inside the Explorer Pane SHALL remain allowed until the next Activity Bar preset change.

#### Scenario: Home preset expands active changes browsing
- **WHEN** the operator clicks the Home icon in the Activity Bar
- **THEN** the ACTIVE CHANGES section is expanded
- **AND** the ARCHIVE section is expanded below it

#### Scenario: Archive preset expands archive browsing
- **WHEN** the operator clicks the Archive icon in the Activity Bar
- **THEN** the ARCHIVE section is expanded
- **AND** the ACTIVE CHANGES section is collapsed

#### Scenario: Projects preset shows Projects panel
- **WHEN** the operator clicks the Projects icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Projects panel

#### Scenario: Specs preset expands only spec browsing
- **WHEN** the operator clicks the Specs icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Specs panel

#### Scenario: Search preset shows Search panel
- **WHEN** the operator clicks the Search icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Search panel

#### Scenario: Validate preset shows Validation panel
- **WHEN** the operator clicks the Validate icon in the Activity Bar
- **THEN** the Explorer Pane switches to the Validation panel

#### Scenario: Opening a tab does not switch panels
- **WHEN** a spec tab or a change tab becomes active while the Projects, Specs, Search, or Validation panel is shown
- **THEN** the Explorer Pane keeps showing that panel
- **AND** a spec tab becoming active while the default section group is shown does not switch to the Specs panel

#### Scenario: Switching projects keeps the Projects panel
- **WHEN** the operator switches projects from the Projects panel and the Main Viewer returns to the Dashboard
- **THEN** the Explorer Pane keeps showing the Projects panel

#### Scenario: Activity Bar can restore a collapsed pane
- **WHEN** the Explorer Pane is collapsed and the operator clicks the Home icon in the Activity Bar
- **THEN** the Explorer Pane expands back to its previous width
- **AND** the ACTIVE CHANGES section is expanded

#### Scenario: Manual toggles persist until the next preset
- **WHEN** the operator applies the Home preset and then manually collapses the ARCHIVE section
- **THEN** the ARCHIVE section stays collapsed
- **AND** the next Activity Bar preset change reapplies that preset's expansion state

### Requirement: Explorer Pane is collapsible
The system SHALL allow the operator to collapse the entire Explorer Pane by clicking the currently active Activity Bar section icon or the dedicated Explorer toggle control. When collapsed, the Activity Bar icon for the current section SHALL still be highlighted, the Explorer toggle SHALL remain visible at the top of the Activity Bar, and the Main Viewer SHALL expand to fill the space. The system SHALL NOT render an independent expand button when the Explorer Pane is collapsed.

#### Scenario: Collapse entire Explorer Pane via Activity Bar toggle
- **WHEN** the operator clicks the currently active icon in the Activity Bar while the Explorer Pane is expanded
- **THEN** the Explorer Pane collapses to zero width
- **AND** the Main Viewer expands to fill the space
- **AND** the active Activity Bar icon remains highlighted
- **AND** the Explorer toggle remains visible at the top of the Activity Bar

#### Scenario: Expand collapsed Explorer Pane via Activity Bar
- **WHEN** the operator clicks any Activity Bar section icon while the Explorer Pane is collapsed
- **THEN** the Explorer Pane expands back to its previous width
- **AND** the corresponding section is expanded and focused
- **AND** the current-project header is rendered again

#### Scenario: No independent expand button when collapsed
- **WHEN** the Explorer Pane is collapsed
- **THEN** no expand button is rendered in the Main Viewer area
- **AND** the Main Viewer fills the available space without any explorer-related controls

### Requirement: Explorer Pane renders a persistent Search panel
The system SHALL render Search as a dedicated Explorer Pane panel separate from the Active Changes and Archive section group, shown alone below the current-project header when active. It SHALL follow the Explorer visual language with a larger fixed header, search input, and persistent result list, and SHALL show result counts, loading state, short-query guidance, empty results, and a clear control as appropriate. State explanations SHALL render in the list area, not as header prose.

#### Scenario: Search panel initial state
- **WHEN** the Explorer Pane is switched to Search and no search query has been entered
- **THEN** the Search panel displays a prominent Search header
- **AND** only the Search panel is shown below the current-project header, following the Explorer visual language
- **AND** it displays a search input
- **AND** the list area displays a localized placeholder explaining the search scope and minimum-query guidance

#### Scenario: Search panel no-results placeholder
- **WHEN** a valid search query returns no matches
- **THEN** the Search panel displays a no-results placeholder in the list area
- **AND** the placeholder includes localized explanatory text for the current query state
- **AND** the sticky header does not repeat that explanation as persistent prose

#### Scenario: Search panel result list
- **WHEN** a valid search query returns matches
- **THEN** the Search panel displays the number of matches
- **AND** it renders each result as a selectable Explorer-style list item with shared type semantics, name, and preview text
- **AND** archived change results are visually distinguishable from active change results when a change result can be resolved to either state
- **AND** result rows use shared entity visual semantics

#### Scenario: Search panel short-query and loading states
- **WHEN** the entered query is too short, or a valid search is running
- **THEN** the list area shows short-query guidance as placeholder content, or the panel shows a loading state
- **AND** a clear control is shown when a query is present

#### Scenario: Search header remains visible while results scroll
- **WHEN** the operator scrolls a long Search result list
- **THEN** the Search header, current query, status, and clear control remain visible at the top of the Search panel
- **AND** only the result list scrolls

### Requirement: Explorer Pane renders a persistent Validation panel
The system SHALL render Validation as a dedicated Explorer Pane panel separate from the section group, shown alone below the current-project header when active. Its title row SHALL show the Validation title and a compact action opening Settings to the Validation section, and SHALL NOT show the result status badge. Before a result exists, explanation and a prominent Run Validate action SHALL live in the list placeholder; after one, a compact reload action and count filters SHALL appear.

#### Scenario: Validation panel initial state
- **WHEN** the Explorer Pane is switched to Validation and no validation result exists
- **THEN** the Validation panel displays a compact Validation header
- **AND** the title row includes a small settings action
- **AND** the title row does not include the post-run reload action before validation has run
- **AND** the title row does not display a validation status badge
- **AND** the list area displays an explanatory placeholder
- **AND** the placeholder displays a prominent text-labeled Run Validate action
- **AND** the header does not display file-status count filters before a result exists

#### Scenario: Validation panel layout constraints
- **WHEN** the Validation panel is shown
- **THEN** only the Validation panel is shown below the current-project header, using a compact header
- **AND** it shows last-run metadata, loading and error states, validation status, and a persistent validation item list
- **AND** persistent validation preferences are kept out of the Explorer header
- **AND** summary counts are not duplicated between the header and the result list
- **AND** last-run metadata sits on its own line so the run button loading spinner does not cause horizontal layout shift

#### Scenario: Settings action opens validation settings
- **WHEN** the operator activates the settings action in the Validation panel title row
- **THEN** the Settings tab opens or focuses in the Main Viewer
- **AND** the Validation settings section is selected or scrolled into view
- **AND** the Validation Explorer panel remains available in the Explorer Pane

#### Scenario: Run Validate explains validation through native title
- **WHEN** the operator focuses or hovers the Run Validate action
- **THEN** the control provides explanatory text through the native button title describing what validation checks
- **AND** the panel does not need a persistent prose description above the action
- **AND** the initial placeholder action may be text-labeled for clarity
- **AND** the post-run header reload action is icon-only because it appears inside the dedicated Validation panel

#### Scenario: Validation panel loading state
- **WHEN** validation is running
- **THEN** the Validation panel displays a loading state
- **AND** the Run Validate action is disabled or indicates that a run is in progress
- **AND** last-run metadata does not shift horizontally because the button width changed

#### Scenario: Validation panel shows post-run reload and status count filters
- **WHEN** validation has completed and file-level status counts are available
- **THEN** the title row displays a compact reload action in the action cluster beside the Settings action
- **AND** the file-status count filters appear in a compact status row below the title row
- **AND** the status row displays compact counts for `failed`, `warning`, and `info`
- **AND** included statuses are visually distinguishable by status tone
- **AND** excluded statuses are visually muted or greyed out
- **AND** activating a count toggles that status between included and excluded
- **AND** the list shows non-passed attention items whose file-level status is currently included

#### Scenario: Validation result list remains persistent
- **WHEN** the operator selects a validation item in the Validation panel
- **THEN** the corresponding document opens or focuses in the Main Viewer when the item is navigable
- **AND** the Validation panel remains visible with the same result state so the operator can continue selecting other validation items

#### Scenario: Validation list reflects active Main Viewer tab
- **WHEN** a navigable validation item corresponds to the document currently active in the Main Viewer
- **THEN** that validation row renders the explorer selected-state styling
- **AND** other validation rows remain unselected unless they match the active tab path

#### Scenario: Validation panel pass state
- **WHEN** validation returns no items requiring attention
- **THEN** the Validation panel displays a passing status
- **AND** it does not render obsolete items from an earlier run

## ADDED Requirements

### Requirement: Explorer Pane renders a current-project header
When the Explorer Pane is visible, the system SHALL render a header row at the top of the pane, at the tab bar's height, that names the active project and shows its task progress. The header SHALL join the Activity Bar's top control into one band without a divider. Choosing the header SHALL open the Projects panel. The pane SHALL NOT render a current-project footer, project avatar, or appearance editor. In narrow layout, the drawer SHALL open to the right of the Activity Bar.

#### Scenario: Header names the active project
- **WHEN** the Explorer Pane is visible with an active project
- **THEN** the top of the pane shows the active project's name and its task progress
- **AND** the header has the same height as the tab bar and lines up with the Activity Bar's top control as one band

#### Scenario: Choosing the header opens the Projects panel
- **WHEN** the operator chooses the current-project header
- **THEN** the Explorer Pane shows the Projects panel
- **AND** the Projects icon in the Activity Bar is highlighted

#### Scenario: No current-project footer
- **WHEN** the Explorer Pane is visible
- **THEN** no current-project footer is rendered at the bottom of the pane

#### Scenario: Narrow drawer keeps the Activity Bar visible
- **WHEN** the application is in narrow layout (viewport width 960px or less) and the operator opens the Explorer drawer
- **THEN** the drawer appears to the right of the 48px Activity Bar with the current-project header at its top
- **AND** the Activity Bar remains visible and interactive

## REMOVED Requirements

### Requirement: Explorer Pane renders current-project footer content
**Reason**: The current project moves to a header at the top of the Explorer Pane, which forms one band with the Activity Bar's top control, and the project selector it opened is replaced by the Projects panel.
**Migration**: See "Explorer Pane renders a current-project header"; switching projects happens in the Projects panel.
