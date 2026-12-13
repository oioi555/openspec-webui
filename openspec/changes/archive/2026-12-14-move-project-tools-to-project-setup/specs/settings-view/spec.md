## MODIFIED Requirements

### Requirement: Tools section groups machine and repository skills
The Settings Tools section SHALL list global integrations under "Machine-shared skills", used by every project without project-specific skills. When the active project uses them, it SHALL offer the copyable `openspec init <project path> --tools <id>` to add a tool to them. It SHALL NOT list the repository's own integrations, its `skillsScope`, or other setup commands, and SHALL point to Project Setup's Skills & Tools section instead. An empty machine group SHALL show a one-line empty state.

#### Scenario: Global-only repository
- **WHEN** the active project has only global evidence
- **THEN** the Settings Tools section lists those tools under "Machine-shared skills"
- **AND** offers adding a tool to them, its picker leaving out project-only tools
- **AND** no zero-detection warning is shown

#### Scenario: Team-shared repository
- **WHEN** the active project has project evidence and `skillsScope: project`
- **THEN** the Settings Tools section does not list the repository's tools or its `skillsScope`, and offers no add-tool command
- **AND** points to Project Setup's Skills & Tools section for them

### Requirement: Language section guides per-project artifact language
The artifact-language block SHALL show a one-line description that each OpenSpec project sets its artifact language in its own `context`, and that Project Setup's AI Context section explains how. The Language section header SHALL link to the official OpenSpec multi-language documentation through a shared documentation URL.

#### Scenario: Help affordance reveals per-project guidance
- **WHEN** the operator views the artifact-language block
- **THEN** it says that each project sets its artifact language in its `context`, explained in Project Setup
- **AND** the detailed existing-project guidance is shown in Project Setup rather than in Settings

#### Scenario: Header docs link uses the shared URL
- **WHEN** the operator views the Language section header
- **THEN** the official OpenSpec multi-language documentation link uses the shared documentation URL
- **AND** follows the docs-link presentation used by the other settings sections

## REMOVED Requirements

### Requirement: Tools section offers commands for the current state
**Reason**: Every command takes the active project's path, so they belong to the project, not to WebUI-wide Settings.
**Migration**: Project Setup's Skills & Tools section offers the per-project commands; see `project-setup-view` "Project Setup offers tool commands for the current state". Adding a tool to the machine-shared skills stays in Settings; see "Tools section groups machine and repository skills".

### Requirement: Tools section offers moving to machine-wide skills
**Reason**: Moving a repository to machine-wide skills is a per-project command.
**Migration**: Project Setup's Skills & Tools section offers it; see `project-setup-view` "Project Setup offers moving to machine-wide skills".
