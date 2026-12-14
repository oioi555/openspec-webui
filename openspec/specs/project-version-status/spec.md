## Purpose

登録された各プロジェクトがどの OpenSpec CLI バージョンで生成されたかを検出し、現在の CLI バージョンと比較して、プロジェクトごとの更新状態を外部に公開する。

## Requirements

### Requirement: Detect per-project OpenSpec generation version
The system SHALL detect the OpenSpec generation version for each registered project by reading the version recorded in the frontmatter of an OpenSpec-generated skill file (`metadata.generatedBy`) within that project. Detection SHALL be read-only and SHALL NOT modify, create, or delete any file in the project. Detection SHALL scan the standard skill directories that OpenSpec generates for representative AI tools.

#### Scenario: Generation version is readable from a skill file
- **WHEN** a registered project contains an OpenSpec-generated skill file
- **AND** that file's frontmatter records a version in `metadata.generatedBy`
- **THEN** the system reports that recorded version as the project's generation version

#### Scenario: Generation version is readable from the shared agents skill root
- **WHEN** a registered project's only OpenSpec-generated skill file is under `.agents/skills`, the shared root used by Codex and vendor-neutral agent skills
- **AND** that file's frontmatter records a version in `metadata.generatedBy`
- **THEN** the system reports that recorded version as the project's generation version

#### Scenario: Generation version is readable from the Command Code skill root
- **WHEN** a registered project's only OpenSpec-generated skill file is under `.commandcode/skills`, the root used by Command Code
- **AND** that file's frontmatter records a version in `metadata.generatedBy`
- **THEN** the system reports that recorded version as the project's generation version

#### Scenario: No skill file exists or version is unreadable
- **WHEN** a registered project contains no OpenSpec-generated skill file
- **OR** a skill file exists but `generatedBy` is absent or unreadable
- **THEN** the system reports the project's generation version as unknown
- **AND** does not raise an error and continues detection for other projects

#### Scenario: Detection does not touch project files
- **WHEN** the system detects a project's generation version
- **THEN** no file in the project is modified, created, or deleted

### Requirement: Compare per-project generation version against the current CLI version
The system SHALL compare each project's detected generation version against the current (global) OpenSpec CLI version to derive a per-project update status. The status SHALL be `up-to-date` when the generation version equals the current CLI version, `update-available` when the current CLI version is newer, and `unknown` when the generation version could not be detected.

#### Scenario: Generation version equals the current CLI version
- **WHEN** a project's generation version equals the current OpenSpec CLI version
- **THEN** the system reports that project's status as up-to-date

#### Scenario: Current CLI version is newer than the generation version
- **WHEN** the current OpenSpec CLI version is newer than the project's generation version
- **THEN** the system reports that project's status as update-available

#### Scenario: Generation version is unknown
- **WHEN** a project's generation version could not be detected
- **THEN** the system reports that project's status as unknown

#### Scenario: Current CLI version is unavailable
- **WHEN** the current OpenSpec CLI version cannot be determined because the CLI is not installed or cannot be executed
- **THEN** the system reports every project's status as unknown

### Requirement: Expose per-project version status through the API
The system SHALL expose the version status of each registered project through the API. Each project entry SHALL include the path, generation version, current CLI version, and update status. The status SHALL be recomputed on server startup and on an explicit manual refresh request. A request made before the startup computation finishes SHALL wait for it. Any per-project detection failure SHALL NOT fail the API response as a whole and SHALL be represented as `unknown` for the affected project.

#### Scenario: Retrieve status for registered projects
- **WHEN** the client requests the per-project version status
- **THEN** the response includes each registered project
- **AND** each entry includes path, detected generation version, the current CLI version used as the comparison baseline, and update status (`up-to-date` / `update-available` / `unknown`)

#### Scenario: Manual refresh recomputes status
- **WHEN** the client requests a manual refresh of the per-project version status
- **THEN** the system re-runs detection for each project
- **AND** returns the recomputed status
- **AND** the recomputed status includes projects registered since the previous computation

#### Scenario: A partial detection failure does not break the response
- **WHEN** detection fails for some projects
- **THEN** the response still succeeds
- **AND** each failed project is represented with the `unknown` status

#### Scenario: No projects are registered
- **WHEN** the client requests the per-project version status
- **AND** no projects are registered
- **THEN** the response contains an empty project list and the current CLI version

#### Scenario: Request during startup waits for the first computation
- **WHEN** a client requests the per-project version status before the startup computation finished
- **THEN** the response arrives after the computation and includes each registered project's status

### Requirement: Derive 2.x project status from the OpenSpec dry run
For an OpenSpec CLI of major version 2 or later, the system SHALL derive each registered project's status from a read-only `openspec update --dry-run --json` run in that project: `update-available` with the file count when changes are listed, else `legacy-cleanup` when a `legacy-artifacts` note is present, else `up-to-date`. A failed or unparseable run SHALL yield `unknown` for that project only. Runs SHALL happen at startup and on manual refresh with bounded concurrency.

#### Scenario: Stale project skills
- **WHEN** the dry run lists `.agents/skills/openspec-propose/SKILL.md` as an update
- **THEN** the project's status is `update-available` with 1 changed file

#### Scenario: Global-only repository
- **WHEN** the dry run in a repository without its own skills lists no changes and no legacy note
- **THEN** the project's status is `up-to-date`, not `unknown`

#### Scenario: Leftover 1.x files
- **WHEN** the dry run lists no changes and carries a `legacy-artifacts` note
- **THEN** the project's status is `legacy-cleanup`

### Requirement: Report machine-wide skill status
For a 2.x CLI, the system SHALL report one machine-wide skill status. It SHALL be `update-available` when any project's dry run carries a `global-skills` note, `up-to-date` when at least one dry run succeeded without that note, and `unknown` otherwise. The API SHALL expose it beside the per-project list.

#### Scenario: Machine skills are stale
- **WHEN** a dry run carries the `global-skills` note
- **THEN** the machine-wide status is `update-available`

### Requirement: Report which skills each project uses
The system SHALL include in each project's version status whether the project uses its own OpenSpec skills (`project`) or the machine's shared ones (`shared`), based on the detected tool integrations, and SHALL omit it when neither is detected or the detection fails.

#### Scenario: Own skills take precedence
- **WHEN** a project holds its own OpenSpec skills and shared skills are also installed
- **THEN** its skills scope is `project`

#### Scenario: Shared skills only
- **WHEN** a project holds no OpenSpec skills and shared skills are installed
- **THEN** its skills scope is `shared`

### Requirement: Report edited machine-wide skill files
The machine-wide skill status SHALL list the machine skill files that `openspec update` would replace or delete and that a dry run marks under `globalSkills.changes` with `edit` set to `edited` or `unknown`, as two path lists without duplicates. Only dry runs carrying the `global-skills` note SHALL count. Both lists SHALL be empty when no such file is reported or the CLI does not report `globalSkills`.

#### Scenario: An edited skill file
- **GIVEN** a dry run carries the `global-skills` note and lists `~/.agents/skills/openspec/SKILL.md` with action `update` and edit `edited`
- **WHEN** the version status is refreshed
- **THEN** the machine-wide status is `update-available` and its edited list holds that path

#### Scenario: A file that cannot be checked
- **GIVEN** a dry run carries the `global-skills` note and lists a file with edit `unknown`
- **WHEN** the version status is refreshed
- **THEN** the machine-wide status lists that path as unverified

#### Scenario: A preview of switching is not counted
- **GIVEN** a project keeps its own skills and its dry run lists `globalSkills` without the `global-skills` note
- **WHEN** the version status is refreshed
- **THEN** none of those files are listed
