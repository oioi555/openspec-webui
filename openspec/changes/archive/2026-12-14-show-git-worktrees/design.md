# Design

## Context

- **The Git reader:** `src/server/git-status.ts` reads the Git state with read-only `git` calls:
  - it runs `rev-parse --show-toplevel`, `status --porcelain=v2 --branch -z`, `log`, and `rev-list` for the unpushed commits;
  - concurrent reads of one project share a single run;
  - a failure becomes `none` or `unavailable`.
- **The UI and polling:** `GET /api/git-status` returns this state for the active project. `GitSection.svelte` in the Outline Panel renders it, and `gitStatusStore` polls it every few seconds while the section is visible.
- **Dedicated Store checkouts (OpenSpec 2.4.0+):**
  - The binding lives in `<project>/openspec/.local/store-checkout.yaml` as `{ version, store, path, project }`. Only `openspec store bind` and `openspec store unbind` write it.
  - The CLI accepts a binding when `store` matches the declared id, `project` equals the canonical project directory, and the checkout at `path` is a healthy checkout of that Store. Without a file, OpenSpec asks the agent to clone and bind one. With a mismatch, OpenSpec stops and asks the user.
- **The project's Store declaration:** the parsed project already carries the `store:` pointer's id and checkout mode, `shared`, `dedicated` or `invalid`.

## Goals / Non-Goals

**Goals:**
- List the worktrees of the project's repository in the Git section.
- For dedicated Store checkouts, show which worktrees are set up, which are not set up yet, and which need attention.
- Stay read-only and cheap enough for the existing polling.

**Non-Goals:**
- Creating, removing, locking, pruning or binding anything.
- Reading other worktrees' uncommitted files or commits.
- Reading each worktree's own `config.yaml`. The active project's declaration decides whether bindings are shown. A branch that changes the declaration is rare.
- The CLI's full health check of the Store checkout. Only whether the path exists is checked.

## Decisions

### Read worktrees in the same Git run

- **The call:** run `git worktree list --porcelain -z` in parallel with `status`, using the same read-only arguments and timeout.
- **Parsing:** each record is a run of NUL-separated fields that ends with an empty field. The fields used are `worktree <path>`, `HEAD <oid>`, `branch refs/heads/<name>`, `detached`, `bare`, `locked[ <reason>]` and `prunable[ <reason>]`.
- **Which records:**
  - bare entries are dropped;
  - `current` is true for the worktree whose resolved path equals the repository root already read;
  - at most 50 worktrees are reported.
- **Failure:** if the worktree call fails, the reader still returns the rest of the state, with `worktrees: []`.

Alternative considered: a separate `/api/git-worktrees` route. Rejected, because the list changes with the same events as the Git state, and the section already polls one route.

The response gains `worktrees: GitWorktree[]`. Each entry has:
- `path`;
- `branch: string | null`;
- `head: string | null` (short id);
- `current: boolean`;
- `locked: boolean`;
- `prunable: boolean`;
- optional `storeCheckout`.

The client treats a missing list as empty.

### Bindings are read by the route, from files only

- **Where:** a new module, `worktree-store-checkout.ts`, exports `readWorktreeBindings(worktrees, { repoRoot, projectRoot, storeId })`.
- **The folder:** for each worktree that is not prunable, it maps the project folder into the worktree with `join(worktree.path, relative(repoRoot, projectRoot))`.
- **The states:** it reads `openspec/.local/store-checkout.yaml` there and returns one of:
  - `bound`, with the `path`;
  - `unbound`, when there is no file;
  - `invalid`, with a reason code:
    - `unreadable`: the file is missing a field or is not YAML;
    - `other-store`: `store` is not the declared id;
    - `other-folder`: `project` differs from the folder's real path, compared the way the CLI does;
    - `missing-checkout`: the path does not exist.
- **When:** the `/api/git-status` route calls it only when the project's checkout mode is `dedicated` and its Store id is set, and attaches the results. The Git reader stays free of OpenSpec knowledge.

Reading the files directly avoids one CLI run per worktree on every poll. `openspec context` takes about a second and would run every few seconds.

### Git section layout

- **Placement:** a "Worktrees" group label with the count sits between the commits and the uncommitted files, because the file list takes the remaining height and scrolls.
- **Each row:**
  - the branch, or the short head with a detached note;
  - the folder's base name, with the full path in the title;
  - a "This project" badge on the current one;
  - a lock icon when locked, and "Folder missing" when prunable.
- **Store checkout line:** with bindings, a second, muted line:
  - "Store checkout set up";
  - "Store checkout not set up yet. Your agent sets it up on first use";
  - "Store checkout needs attention:" with the reason in the warning tone.
- **When shown:** only when there are 2 or more worktrees.

## Risks / Trade-offs

- [The worktree path differs from the root only by symlinks] → Compare resolved real paths. Fall back to resolved paths if `realpath` fails.
- [The checkout path exists but is not a healthy Store checkout] → It is shown as set up. OpenSpec's own error names the problem when it runs. This is noted in the Non-Goals.
- [Many worktrees, each with a binding file to read on every poll] → The cap of 50 and small file reads keep it cheap. The reads happen only for dedicated checkouts.
