# settings-view Specification

## Purpose
Settings view for configuring OpenSpec WebUI preferences.

## Requirements

### Requirement: Settings view includes validation execution preferences
The Settings view SHALL render as a main-tab page in the Main Viewer and include a Validation section with execution preferences for strict mode, optional concurrency, and automatic runs. The Validation section SHALL participate in the existing Settings section navigation without closing or replacing the Settings tab. Other UI surfaces, including the Validation Explorer panel, SHALL be able to open Settings directly to the Validation section.

#### Scenario: Configure validation preferences from Settings
- **WHEN** the operator opens the Validation section in Settings
- **THEN** the settings content includes controls for strict validation, auto-run, and concurrency
- **AND** changing those controls updates the persisted validation preferences used by future validation runs

#### Scenario: Validation Explorer panel does not own preference controls
- **WHEN** the operator opens the Validation panel in the Explorer Pane
- **THEN** persistent validation preference controls are not rendered in the Explorer panel header
- **AND** those preferences remain configurable from Settings

#### Scenario: Navigate to Validation within Settings
- **WHEN** the operator selects Validation in the Settings section navigation
- **THEN** the visible or scroll-targeted settings content updates to the Validation section
- **AND** the Settings tab is not closed or replaced

#### Scenario: Open Settings directly to Validation section
- **WHEN** another UI surface requests Settings with the Validation section selected
- **THEN** the Settings tab opens or focuses in the Main Viewer
- **AND** the Validation settings section is selected or scrolled into view

### Requirement: Settings provides an independent Language section
The Settings view SHALL expose Language as an independent section in its section navigation rather than placing the WebUI locale control inside General. The section SHALL present a WebUI display-language block and an OpenSpec artifact-language block as separate labeled sub-blocks, and SHALL NOT present the two settings as synchronized. The display-language block SHALL be a labeled row with the locale selector right-aligned, like the label-plus-control layout of other sections.

#### Scenario: Navigate directly to Language
- **WHEN** the operator selects Language in the Settings section navigation
- **THEN** the independent Language section becomes the visible or scroll-targeted section
- **AND** the locale selector is no longer presented inside General

#### Scenario: Distinguish the two language concerns
- **WHEN** the operator views the Language section
- **THEN** the section presents a WebUI display-language labeled row with the locale selector right-aligned
- **AND** presents the OpenSpec artifact-language concern as a separately labeled block
- **AND** does not imply that the two settings are synchronized

#### Scenario: Guide an existing project
- **WHEN** the operator views the artifact-language block and activates the help affordance on its heading
- **THEN** the block's visible description states that artifact language is configured per-project in OpenSpec context
- **AND** the revealed guidance directs existing projects to edit `context` in `openspec/config.yaml`
- **AND** states that structural headings and `SHALL` / `MUST` remain in English

#### Scenario: Link the official multi-language documentation from the header
- **WHEN** the operator views the Language section header
- **THEN** the header presents a documentation link to the official OpenSpec multi-language documentation
- **AND** the link presentation matches the docs-link pattern used by the other settings sections

#### Scenario: Show the new-project command below the guidance
- **WHEN** the active WebUI locale is Japanese
- **THEN** the bottom command example is labeled for new-project initialization
- **AND** contains `openspec init --language "Japanese"`

#### Scenario: Copy without mutating project configuration
- **WHEN** the operator copies the artifact-language command example
- **THEN** the example command is placed on the clipboard
- **AND** the browser does not execute the command or modify `openspec/config.yaml`

#### Scenario: Changing WebUI locale updates only the example
- **WHEN** the operator changes the WebUI display language while Settings is open
- **THEN** the Settings interface and the convenience language value in the example update to the selected locale
- **AND** no OpenSpec project configuration is changed

### Requirement: Tools section groups machine and repository skills
The Settings Tools section SHALL list global integrations under a "This machine" group, explained as shared by every project on this machine, and project integrations under a "This repository" group, explained as kept for team sharing, tools without a global folder, or the GitHub Copilot cloud agent. The repository group SHALL show whether `openspec/config.yaml` records `skillsScope: project`. An empty group SHALL show a one-line empty state; the warning SHALL appear only when both are empty.

#### Scenario: Global-only repository
- **WHEN** the active project has only global evidence
- **THEN** the machine group lists those tools and the repository group shows its empty state
- **AND** no zero-detection warning is shown

#### Scenario: Team-shared repository
- **WHEN** the active project has project evidence and `skillsScope: project`
- **THEN** the repository group lists those tools and states that the repository keeps its own skills

### Requirement: Tools section offers commands for the current state
The Tools section SHALL offer copyable commands that match the detected state:
- `openspec init --tools <id>` to add a tool, labelled for this machine, or for the repository when it has project skills;
- `openspec init --scope project` to keep skills in the repository;
- `openspec init` when nothing is detected.

Command tokens SHALL stay in English.

#### Scenario: Add a tool to a project-scope repository
- **WHEN** the repository has project-scope skills, with or without `skillsScope: project` recorded
- **THEN** the add-tool command is labelled as adding to this repository and its picker includes project-only tools

### Requirement: Tools section offers moving to machine-wide skills
The Tools section SHALL offer `openspec init --scope global` for a project-scope repository only when every configured tool supports global skills and no GitHub Copilot cloud agent files exist. Otherwise it SHALL show why the move is not available.

#### Scenario: Offer moving to machine-wide skills
- **WHEN** the repository has project-scope skills for Claude Code and Codex only
- **THEN** the section offers `openspec init --scope global`

#### Scenario: Project-only tool blocks the move
- **WHEN** the repository has project-scope skills for a tool recorded as project install only
- **THEN** the section does not offer `openspec init --scope global` and names that tool as the reason

### Requirement: Tools rows show scope support and legacy state
Each Tools row SHALL show the tool's skill scope support from the served tool reference. An integration whose only evidence is 1.x command files SHALL be labelled as 1.x legacy with an `openspec update` hint. A shared `.agents` integration with several marker targets SHALL be labelled with the display names of those targets.

#### Scenario: 1.x command-only integration
- **WHEN** a detected integration has Commands evidence and no Skills evidence
- **THEN** its row shows a 1.x legacy label and the `openspec update` hint

#### Scenario: Multi-target shared tree
- **WHEN** the shared `.agents` integration lists targets `codex`, `cursor`, and `kimi`
- **THEN** its label reads Shared `.agents` with Codex, Cursor, and Kimi Code

### Requirement: Settings documentation links target current OpenSpec docs
Every OpenSpec documentation link shown in Settings and the Add Project dialog SHALL point to a current page of the official OpenSpec documentation site. No link SHALL point to documentation of the retired `/opsx` command files. The links SHALL be defined in one shared module.

#### Scenario: Open the init reference
- **WHEN** the operator follows the init reference link in the Tools section
- **THEN** the official documentation page for `openspec init` opens

### Requirement: Language section guides per-project artifact language
The artifact-language block SHALL show a one-line description that artifact language is configured separately in each OpenSpec project's context, plus a help affordance on its heading that SHALL direct existing projects to edit `context` in `openspec/config.yaml` and SHALL state that OpenSpec structural headings and `SHALL` / `MUST` keywords remain in English. The Language section header SHALL link to the official OpenSpec multi-language documentation through a shared documentation URL.

#### Scenario: Help affordance reveals per-project guidance
- **WHEN** the operator activates the help affordance on the artifact-language block heading
- **THEN** guidance directs existing projects to edit `context` in `openspec/config.yaml`
- **AND** states that OpenSpec structural headings and `SHALL` / `MUST` keywords remain in English

#### Scenario: Header docs link uses the shared URL
- **WHEN** the operator views the Language section header
- **THEN** the official OpenSpec multi-language documentation link uses the shared documentation URL
- **AND** follows the docs-link presentation used by the other settings sections

### Requirement: Language section offers a copy-only new-project init command
The artifact-language block SHALL show a copyable `openspec init --language "<language>"` command example for new projects below its heading. The example SHALL use the human-readable language of the active WebUI locale and SHALL be labeled so it is not presented as an update command for the active project. Copying SHALL place the command on the clipboard only and SHALL NOT execute it.

#### Scenario: Example follows the active WebUI locale
- **WHEN** the active WebUI locale is English
- **THEN** the example below the artifact-language heading contains `openspec init --language "English"`
- **AND** its label marks it as a new-project command, not an update command for the active project

#### Scenario: Copy does not execute the command
- **WHEN** the operator copies the command example
- **THEN** the command is placed on the clipboard
- **AND** the command is not executed

### Requirement: General section offers an "Open files with" preference
The Settings General section SHALL offer an "Open files with" preference that controls how links to local files are opened. The choices SHALL be: copy path (default), VS Code, Grok Build (formerly Cursor), Devin Desktop (formerly Windsurf), VSCodium, Antigravity IDE, Zed, and Custom URL template. The preference SHALL be stored in the browser, persist across reloads, apply to all projects, and keep saved Cursor and Windsurf choices.

#### Scenario: Default value
- **WHEN** the user opens Settings → General for the first time
- **THEN** "Open files with" shows "Copy path"

#### Scenario: Choose an editor
- **WHEN** the user selects "Zed" and reloads the page
- **THEN** "Open files with" still shows "Zed"

#### Scenario: Renamed editors keep saved choices
- **GIVEN** the user selected Windsurf before the rename
- **WHEN** the user opens Settings → General
- **THEN** "Open files with" shows "Devin Desktop (formerly Windsurf)"

#### Scenario: Custom template input
- **WHEN** the user selects "Custom URL template"
- **THEN** a text field for the template appears with a hint that `{path}` and `{line}` are replaced
- **AND** a template that is not an allowed URL scheme is flagged as invalid and is not used

#### Scenario: Editor opening depends on the local machine
- **WHEN** an editor option is selected
- **THEN** the section explains that the editor must be installed on the machine running the browser and must have its URL handler registered

### Requirement: Settings section navigation is provided by the Outline Panel
The Settings section navigation SHALL be the Outline Panel's outline for the Settings tab, listing every Settings section, such as General, Language, Tools, Commands, Validation, and Versions, in display order. The Settings view SHALL NOT render a section navigation of its own beside or above its content at any viewport width. Opening Settings at a section SHALL scroll to it and mark it current in the outline.

#### Scenario: No in-view navigation
- **WHEN** the operator opens the Settings tab at any viewport width
- **THEN** the Settings content starts without a section navigation of its own
- **AND** the Outline Panel lists the Settings sections

#### Scenario: Navigate from the Outline Panel
- **WHEN** the operator chooses Tools in the Outline Panel while Settings is active
- **THEN** the Settings content scrolls to the Tools section
- **AND** the Settings tab is not closed or replaced

#### Scenario: Open Settings at a section marks it current
- **WHEN** another UI surface requests Settings with the Validation section selected
- **THEN** the Settings content scrolls to the Validation section
- **AND** the Outline Panel marks Validation as the current entry
