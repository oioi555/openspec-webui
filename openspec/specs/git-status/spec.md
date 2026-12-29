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

### Requirement: Server reports the repository's worktrees
The Git state SHALL list the repository's worktrees, as Git reports them, with each worktree's path, its branch or that HEAD is detached, whether it holds the requested project, and whether Git marks it locked or prunable. A bare repository entry SHALL be left out. Reading them SHALL follow the same read-only rules as the rest of the Git state. When the worktree lookup alone fails, the rest of the Git state SHALL still be reported.

#### Scenario: Two worktrees
- **GIVEN** the project's repository is on `main` and has a second worktree at `../app-feature` on branch `feature`
- **WHEN** a client requests the Git state
- **THEN** the response lists both worktrees with their branches
- **AND** only the first is marked as holding the project

#### Scenario: Locked and prunable worktrees
- **GIVEN** one worktree is locked and another's folder was deleted
- **WHEN** a client requests the Git state
- **THEN** the first is reported locked and the second prunable

#### Scenario: Worktree lookup fails
- **WHEN** `git worktree list` fails but `git status` succeeds
- **THEN** the response reports the branch, commits, and files, with no worktrees

### Requirement: Worktrees report their dedicated Store checkout
When the requested project declares a dedicated Store checkout, each worktree SHALL report its binding from `openspec/.local/store-checkout.yaml` in the project's folder inside that worktree, without running the OpenSpec CLI. The binding SHALL be `bound` with its checkout path when the file names the declared Store and that folder and the checkout path exists, `unbound` when there is no file, and `invalid` with a short reason otherwise. Without a dedicated checkout, no binding SHALL be reported.

#### Scenario: A worktree not set up yet
- **GIVEN** the project declares `store: { id: team, checkout: dedicated }` and a second worktree has no binding file
- **WHEN** a client requests the Git state
- **THEN** that worktree's binding is `unbound`

#### Scenario: A copied binding
- **GIVEN** a worktree's binding file names another folder as its project
- **WHEN** a client requests the Git state
- **THEN** that worktree's binding is `invalid` and says the binding was made for another folder

#### Scenario: Shared checkout
- **GIVEN** the project declares `store: team`
- **WHEN** a client requests the Git state
- **THEN** no worktree reports a binding

### Requirement: Git section lists worktrees
When the repository has more than one worktree, the Git section SHALL show a Worktrees group with their number and one row each: the branch, or the short commit when detached; the folder name, with the full path on hover; a marker on the one holding this project; and whether it is locked or prunable. With a dedicated Store checkout, each row SHALL also show whether its Store checkout is set up, not set up yet, or needs attention. The group SHALL offer no action that changes a worktree.

#### Scenario: One worktree
- **WHEN** the repository has only the project's own worktree
- **THEN** the Git section shows no Worktrees group

#### Scenario: Several worktrees
- **GIVEN** the repository has worktrees on `main` and `feature`
- **WHEN** the operator views the Git section
- **THEN** the Worktrees group shows 2, lists both branches, and marks the `main` worktree as this project

#### Scenario: Store checkout states
- **GIVEN** the project uses a dedicated Store checkout, the `main` worktree is bound, and the `feature` worktree has no binding
- **WHEN** the operator views the Git section
- **THEN** the `main` row says its Store checkout is set up and the `feature` row says it is not set up yet

### Requirement: Slow repositories do not hold up other requests
The system SHALL wait for a project's folder without blocking other requests before it starts Git there, and SHALL check in the same way whether a worktree's bound Store checkout exists.

#### Scenario: Repository on a slow drive
- **GIVEN** a project on a network drive that takes several seconds to answer
- **WHEN** a client requests the Git status of the project
- **THEN** other requests are answered meanwhile
- **AND** the Git status is reported once the drive has answered

#### Scenario: Bound checkout on a slow drive
- **GIVEN** a worktree is bound to a Store checkout on a network drive that takes several seconds to answer
- **WHEN** a client requests the Git status of the project
- **THEN** other requests are answered meanwhile
- **AND** the worktree reports its binding once the drive has answered
