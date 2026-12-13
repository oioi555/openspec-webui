## MODIFIED Requirements

### Requirement: Warn when the active repository has no detected integrations
Project Setup's Skills & Tools section SHALL render a warning-style placeholder when an active repository has no detected OpenSpec integration artifacts in either the project scope or the global scope. The placeholder SHALL explain that no repository integrations were found and SHALL direct the operator to the existing `openspec init <active-repository-path>` guidance without claiming the repository is unsupported.

#### Scenario: Tools shows a warning placeholder for zero detection
- **WHEN** an active repository is selected and detection returns no project or global integrations
- **THEN** the Skills & Tools integration list area shows a warning-style placeholder
- **AND** the existing copyable `openspec init <active-repository-path>` guidance remains available

#### Scenario: Tools does not show the warning when integrations exist
- **WHEN** one or more OpenSpec integration artifacts are detected for the active repository
- **THEN** Skills & Tools lists the detected integrations
- **AND** does not show the zero-detection warning placeholder

#### Scenario: Global-only evidence does not trigger the warning
- **WHEN** the repository has no OpenSpec skills but global OpenSpec skills are detected
- **THEN** Skills & Tools says that the project uses the machine-shared skills instead of the zero-detection warning
- **AND** the Settings Tools section lists the global integrations under "Machine-shared skills"

### Requirement: Tools section is read-only with guidance and detected integrations
The Settings sidebar SHALL label the section previously labeled `Workflow` as `Tools`; a more descriptive in-page heading is permitted. The section SHALL be read-only with no selection or format-fixing setting. It SHALL explain how OpenSpec installs per-tool commands and skills and that re-running `openspec init` adds or removes them, SHALL link the supported-tools and `openspec init` CLI docs, SHALL list machine integrations with a refresh control, and SHALL NOT call them installed tools.

#### Scenario: Tools section shows explanation and documentation link
- **WHEN** the operator opens the Tools section in Settings
- **THEN** the section explains the integration mechanism
- **AND** links to the official supported-tools documentation using the shared URL constant
- **AND** links to the `openspec init` CLI reference using the shared URL constant
- **AND** both documentation links render together in the same docs-link paragraph

#### Scenario: Tools section shows init guidance
- **WHEN** the operator opens the Tools section in Settings
- **THEN** the section explains that re-running `openspec init` adds or removes per-repository tool integrations

#### Scenario: Tools section lists detected integrations
- **WHEN** the active repository has detected integrations
- **THEN** the Settings section lists each machine-wide integration with tool name, Commands/Skills delivery, example invocation, and detection source
- **AND** Project Setup's Skills & Tools lists the repository's own integrations with the same fields

#### Scenario: Tools section refresh re-runs detection
- **WHEN** the operator activates the refresh control in the Tools section
- **THEN** the system re-runs repository detection
- **AND** the detected integrations list updates to reflect the current repository state

#### Scenario: Tools section avoids installed-tools wording
- **WHEN** the Tools section renders its content
- **THEN** the copy refers to "OpenSpec integrations configured for this repository"
- **AND** does not describe detected tools as "installed tools"

#### Scenario: Tools section has no selection settings
- **WHEN** the operator views the Tools section
- **THEN** no command-format selection, global fixing, or per-command format-fixing control is rendered

#### Scenario: Tools section label and documentation URLs
- **WHEN** the operator views the Settings sidebar and the Tools section
- **THEN** the former `Workflow` section is labeled `Tools` in the sidebar, with a more descriptive in-page heading permitted
- **AND** the supported-tools link targets `https://github.com/Fission-AI/OpenSpec/blob/main/docs/supported-tools.md`
- **AND** the init link targets `https://github.com/Fission-AI/OpenSpec/blob/main/docs/cli.md#openspec-init`

#### Scenario: Tools section shows the active repository path
- **WHEN** an active project is selected while the operator views Project Setup's Skills & Tools section
- **THEN** the section surfaces the active repository path inside each copyable `openspec init` command block
- **AND** the Settings Tools section shows the repository path only in the command that adds a tool to the machine-shared skills
- **AND** the full path is available via the element title attribute when the visible command is truncated

#### Scenario: Tools section exposes a copyable init command for the active repository
- **WHEN** an active project with no detected integrations is selected while the operator views Project Setup's Skills & Tools section
- **THEN** the section renders a command block containing `openspec init <active-repository-path>`
- **AND** the block uses the same code-plus-copy-button affordance as the Versions section update command
- **AND** activating the copy control places the command on the clipboard only and does not execute it

#### Scenario: Tools section keeps init token in English
- **WHEN** Project Setup's Skills & Tools section renders the copyable init command block under a non-English active locale
- **THEN** the `openspec init` token remains in English
- **AND** only the surrounding label and copy-button aria text are localized

#### Scenario: Tools section empty state when no active project
- **WHEN** no project is active while the operator views the Tools section
- **THEN** the section renders an empty-state message in place of the path display and copyable command block
- **AND** the supported-tools documentation link and refresh control remain visible
- **AND** the read-only constraints are preserved

### Requirement: Offer a copyable init command for the active repository
When nothing is detected, Project Setup's Skills & Tools SHALL show a copyable `openspec init <active-repository-path>` block after the zero-detection warning, with the Versions section's code-plus-copy-button affordance and the shared copy-command helper, the `openspec init` token in English in every locale. Copying SHALL only place the command on the clipboard; the browser SHALL NOT run `openspec init`. With no active project, Project Setup's empty state replaces it.

#### Scenario: Init block follows the integration list
- **WHEN** an active project with no detected integrations is selected in Project Setup's Skills & Tools section
- **THEN** the copyable init command block renders after the zero-detection warning
- **AND** embeds the active repository path, with the full path in the title attribute when the visible command is truncated

#### Scenario: Copy uses the shared helper without executing
- **WHEN** the operator activates the init block's copy control
- **THEN** the shared copy-command helper places the command on the clipboard
- **AND** the browser does not execute `openspec init`

#### Scenario: No active project shows an empty state
- **WHEN** no project is active
- **THEN** Project Setup's empty state replaces the copyable init command block
- **AND** the Settings Tools section keeps its supported-tools documentation link, refresh control, and read-only constraints
