# Tasks

## 1. Server

- [x] 1.1 In `src/server/git-status.ts`, add `parseGitWorktrees` for `git worktree list --porcelain -z`. Run it with the existing read-only arguments, in parallel with `status`. Mark `current`, drop bare entries, cap the list at 50, and fall back to `[]` when the call fails. Extend `GitStatusResponse` in `src/shared/types.ts` with `worktrees` and `GitWorktree`. Add tests:
  - parsing branch, detached, locked and prunable entries, and paths with spaces;
  - the current worktree;
  - a failing worktree call.
- [x] 1.2 Add `src/server/worktree-store-checkout.ts` with `readWorktreeBindings`. It returns `bound` with the path, `unbound`, or `invalid` with `unreadable`, `other-store`, `other-folder` or `missing-checkout`. It maps the project folder into each worktree and skips prunable ones. Add tests with temporary folders, including a project in a subfolder of the repository.
- [x] 1.3 In `/api/git-status`, attach the bindings when the project's Store checkout mode is `dedicated` and its id is set. Add an integration test with a real repository and two worktrees.

## 2. Git section

- [x] 2.1 Mirror `GitWorktree` in `frontend/src/lib/types/api.ts`, and treat a missing `worktrees` as empty in the Git status store.
- [x] 2.2 In `GitSection.svelte`, render the Worktrees group between the commits and the uncommitted files, only with 2 or more worktrees. Each row shows the branch or the short head with a detached note, the folder name with the full path as the title, a "This project" badge, a lock icon or "Folder missing", and the Store checkout line when present. Add messages in 7 locales and source tests.

## 3. Verify

- [x] 3.1 Run `npm test`, `npm run typecheck` and `openspec validate --all --strict`, and confirm that the vite watch bundle contains the change. Probe the API in a scratch repository with two worktrees, one of them locked, and with a dedicated Store declaration and one bound worktree.
