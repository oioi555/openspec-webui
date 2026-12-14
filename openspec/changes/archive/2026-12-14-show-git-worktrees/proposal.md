# Proposal

## Why

With Git worktrees, one repository has several working folders, each on its own branch. Agents often work in one worktree per change. The Git section in the Outline Panel shows only the folder the project was registered from, so the operator cannot see from the WebUI which other worktrees exist, which branch each is on, or whether one is locked or gone.

OpenSpec 2.4.0 added dedicated Store checkouts (`store: { id, checkout: dedicated }`). There, each worktree needs its own checkout of the Store, bound with `openspec store bind` and recorded in the worktree's `openspec/.local/store-checkout.yaml`. A worktree without a binding stops OpenSpec until an agent creates one. A binding copied from another folder stops it too, until the user fixes it. The WebUI shows the binding of the registered folder only.

A worktree list was proposed earlier and withdrawn, because dedicated checkouts were not released yet. They are now.

## What Changes

- **Git state:** the server reports the repository's worktrees, read with `git worktree list --porcelain -z`. For each worktree it reports:
  - its path and branch, or that HEAD is detached;
  - whether it is the one the project lives in;
  - whether Git marks it locked or prunable.
  
  This is read-only, like the rest of the Git state.
- **Dedicated Store checkouts:** when the active project declares a dedicated Store checkout, each worktree also reports its binding, read from its own `openspec/.local/store-checkout.yaml` without running the CLI:
  - bound, with the checkout path;
  - not set up yet;
  - needs attention, with the reason.
- **Git section:** a Worktrees group lists them when the repository has more than one. Each row shows the branch, the folder, a "this project" marker, and the locked or prunable state. With a dedicated Store checkout, each row also shows the binding state.
- **Not included:** no action creates, removes or binds a worktree, and the uncommitted files of other worktrees are not read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `git-status`: the server reports worktrees, with their Store checkout binding when the project uses dedicated checkouts, and the Git section lists them.

## Impact

- **Server:**
  - `src/server/git-status.ts`: worktree parsing and reading;
  - a new `src/server/worktree-store-checkout.ts`, which reads the bindings;
  - `src/server/routes/api.ts`: the `/api/git-status` route;
  - `src/shared/types.ts`.
- **Frontend:**
  - `frontend/src/lib/types/api.ts`;
  - `components/layout/GitSection.svelte`;
  - messages in 7 locales.
- **Not changed:**
  - no new API route;
  - polling stays as it is: one more `git` call per refresh, plus small file reads only for dedicated Store checkouts.
