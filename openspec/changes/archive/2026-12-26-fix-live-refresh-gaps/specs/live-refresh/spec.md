## MODIFIED Requirements

### Requirement: Watch relevant OpenSpec files and directories
The system SHALL watch the OpenSpec directory of each active session's project with its own chokidar watcher, created on activation and closed when the session's reference count reaches zero. Relevant files SHALL be markdown files, `config.yaml`, `config.yml`, and files directly inside a change directory. Below the watched directory, `node_modules` and dot-entries other than a change's `.openspec.yaml` SHALL be ignored. Updates SHALL be classified as affecting `project`, `specs`, or `changes`.

#### Scenario: Classify unsupported markdown as project refresh
- **WHEN** a file event occurs for a markdown file not under `specs/`, `changes/`, and not named `project.md` or `AGENTS.md`
- **THEN** the watcher classifies the update as affecting `project`
- **AND** a project-scoped refresh is triggered

#### Scenario: Ignore irrelevant files
- **WHEN** a file event occurs below the watched directory for a file under `node_modules`, a dotfile other than a change's `.openspec.yaml`, or a non-markdown file that is neither a config file nor directly inside a change directory
- **THEN** the watcher ignores the event

#### Scenario: Project below a dot folder
- **WHEN** the project's path contains a folder whose name starts with a dot, such as `.claude/worktrees/task/`
- **AND** a relevant file in its OpenSpec directory changes
- **THEN** the watcher reports the change as it does for any other project

#### Scenario: Other File in a change directory
- **WHEN** a file directly inside an active or archived change directory changes, such as `notes.json` or `.openspec.yaml`
- **THEN** the system classifies the update as affecting `changes`
- **AND** uses the change directory name as the affected entity ID

#### Scenario: Watcher follows the session lifecycle
- **WHEN** a project session is activated
- **THEN** its chokidar watcher is created
- **AND** the watcher is closed when the session's reference count reaches zero

#### Scenario: Classify a config change as project-scoped
- **WHEN** a file event occurs for `config.yaml` or `config.yml` in a watched project
- **THEN** the system classifies the update as affecting `project`

#### Scenario: Classify a spec file change
- **WHEN** a file event occurs under `specs/<capability>/` in a watched project
- **THEN** the system classifies the update as affecting `specs`
- **AND** uses the capability directory name as the affected entity ID

#### Scenario: Classify a change directory event
- **WHEN** a directory is added or removed under `changes/` or `changes/archive/` in a watched project
- **THEN** the system classifies the update as affecting `changes`

#### Scenario: Multiple watchers for multiple active projects
- **WHEN** project A and project B both have active sessions with bound clients
- **THEN** both projects have independent chokidar watchers running simultaneously
- **AND** file changes in project A do not trigger events for project B's clients
