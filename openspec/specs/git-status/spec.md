# git-status Specification

## Purpose

Shows the Git state of the active project on the Dashboard, so an operator working on several projects notices work that is not committed or pushed yet.

## Requirements

### Requirement: Server reports a project's Git state
The system SHALL expose the Git state of the requested project through `GET /api/git-status`: the branch, the upstream with ahead and behind counts, the latest 5 commits, and the uncommitted files of the repository containing the project. A commit missing from the upstream SHALL be marked as not pushed.

#### Scenario: Repository with uncommitted and unpushed work
- **GIVEN** a project on branch `main` with one commit its upstream does not have and two uncommitted files
- **WHEN** a client requests its Git state
- **THEN** the response names branch `main`, reports 1 commit ahead, and lists both files
- **AND** only the newest commit is marked as not pushed

#### Scenario: Branch without an upstream
- **WHEN** the project's branch has no upstream
- **THEN** the response reports no upstream and no ahead or behind count
- **AND** no commit is marked as not pushed

#### Scenario: Detached HEAD
- **WHEN** the repository has no branch checked out
- **THEN** the response reports no branch name and the short id of the checked-out commit

#### Scenario: Repository without commits
- **WHEN** the repository has no commit yet
- **THEN** the response reports the branch, an empty commit list, and the uncommitted files

#### Scenario: Each client sees its own project
- **WHEN** two clients bound to different projects request the Git state
- **THEN** each receives the state of its own project's repository

### Requirement: Git state distinguishes no repository from a failure
The system SHALL report that a project has no repository when it is outside any Git repository or Git is not installed, and SHALL report the state as unavailable when Git fails or does not answer in time. Neither case SHALL fail the request.

#### Scenario: Project outside a repository
- **WHEN** the project is not inside a Git repository
- **THEN** the response reports that there is no repository

#### Scenario: Git not installed
- **WHEN** Git cannot be started because it is not installed
- **THEN** the response reports that there is no repository

#### Scenario: Git does not answer
- **WHEN** Git does not finish within the time limit
- **THEN** the response reports the state as unavailable

### Requirement: Reading Git state leaves the repository unchanged
The system SHALL only read the repository. It SHALL NOT contact a remote, SHALL NOT take a lock that could make the operator's own Git commands fail, and SHALL NOT start a file system monitor configured by the repository.

#### Scenario: Commit during a refresh
- **WHEN** the operator commits while the WebUI reads the Git state
- **THEN** the commit succeeds without an index lock error

#### Scenario: No remote access
- **WHEN** the WebUI reads the Git state
- **THEN** the ahead and behind counts reflect the last fetch
- **AND** no remote is contacted

### Requirement: Dashboard shows a Git section
While the Dashboard tab is active, the Outline Panel SHALL show a Git section with the branch name, the ahead and behind counts when they are not zero, the latest commits, and the number of uncommitted files with the files listed. It SHALL offer no action that changes the repository.

#### Scenario: Show branch and sync state
- **GIVEN** the active project is on `main`, 2 commits ahead of its upstream
- **WHEN** the operator views the Dashboard
- **THEN** the Git section shows `main` and 2 commits ahead
- **AND** it does not show a behind count

#### Scenario: Open the project in the editor
- **WHEN** the "Open files with" setting names an editor and the operator chooses the open-project button in the Git section header
- **THEN** the registered project folder opens in that editor
- **AND** the button is absent while the setting copies paths

#### Scenario: Clean repository
- **WHEN** the active project has no uncommitted files
- **THEN** the Git section says that there are no uncommitted files

#### Scenario: No repository
- **WHEN** the active project has no repository
- **THEN** the Outline Panel shows no Git section

#### Scenario: State unavailable
- **WHEN** the Git state is unavailable
- **THEN** the Git section says that it is unavailable

### Requirement: Git section lists uncommitted files
The Git section SHALL list each uncommitted file once, with its path relative to the repository and whether it was added, modified, deleted, renamed, conflicted, or is untracked. The list SHALL scroll within the height left in the panel so that the sections below it stay in view, and SHALL show at most 200 files together with the total count.

#### Scenario: Open a file
- **WHEN** the operator chooses an uncommitted file that still exists
- **THEN** the file opens according to the "Open files with" setting

#### Scenario: Deleted file
- **WHEN** an uncommitted file was deleted
- **THEN** its row shows that it was deleted and cannot be chosen

#### Scenario: Files with spaces or non-ASCII names
- **WHEN** an uncommitted file's path contains spaces or Japanese characters
- **THEN** its row shows the path as it is on disk

#### Scenario: More files than fit
- **GIVEN** the panel is tall enough for its other sections and a few files
- **WHEN** the uncommitted files do not fit
- **THEN** only the file list scrolls
- **AND** Project Setup stays in view

#### Scenario: Many files
- **WHEN** the repository has 350 uncommitted files
- **THEN** the section lists 200 files and shows the total of 350

### Requirement: Git section stays current
While the Git section is visible, it SHALL show a change in the repository within 10 seconds without operator action, and immediately reload after a project switch. It SHALL NOT read the Git state while the section is not shown or the browser page is hidden.

#### Scenario: A commit appears
- **GIVEN** the Git section is visible
- **WHEN** the operator commits in a terminal
- **THEN** within 10 seconds the section shows the new commit and the files left uncommitted

#### Scenario: Return to the page
- **WHEN** the operator returns to a browser page that was hidden
- **THEN** the section reloads the Git state

#### Scenario: Switch projects
- **WHEN** the operator switches to another project
- **THEN** the section never shows the previous project's Git state for the new project

#### Scenario: Section not shown
- **WHEN** the section is collapsed, the Outline Panel is closed, or another tab is active
- **THEN** the WebUI does not request the Git state periodically
