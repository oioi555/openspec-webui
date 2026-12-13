## MODIFIED Requirements

### Requirement: Read-only Tools settings section
The Tools settings section SHALL be read-only. It SHALL explain how OpenSpec installs per-tool commands and skills and that per-repository integrations are added or removed by re-running `openspec init`, SHALL link to the supported-tools documentation and the `openspec init` CLI reference, SHALL list this machine's detected integrations, and SHALL NOT include a command-format selection control. The active repository path and its copyable `openspec init` block SHALL be in Project Setup.

#### Scenario: Tools section explains integrations without format controls
- **WHEN** the operator opens the Tools section with an active repository
- **THEN** the section explains per-tool installation and `openspec init` re-runs and shows this machine's detected integrations
- **AND** it shows no repository path, which Project Setup shows
- **AND** no command-format selection control is rendered
