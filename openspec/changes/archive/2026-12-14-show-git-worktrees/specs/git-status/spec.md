## ADDED Requirements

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
