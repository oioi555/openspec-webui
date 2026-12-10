# Design

## Context

- File watchers cover only a project's `openspec/` directory, so edits and commits elsewhere produce no event.
- `/api` routes that depend on a project resolve it from `X-Project-Id`; the OpenSpec CLI is already launched with `execFile` and a timeout.
- The Dashboard publishes `related: { kind: 'project-status' }` with no payload, and the Outline Panel renders the Project Setup component, which reads stores itself. Section open states are local to the panel.
- AI agents often run Git in the same repository at the same time.

## Goals / Non-Goals

**Goals:**
- Show the active project's Git state cheaply, without ever getting in the way of Git commands run elsewhere.

**Non-Goals:**
- Git actions, diffs, or fetching.
- Git state of inactive projects, for example in the Projects panel.
- A Git section on Spec and Change tabs.

## Decisions

### Run the `git` command, read-only

A new `src/server/git-status.ts` runs `git` through `execFile` (no shell) in the project root:
- `git rev-parse --show-toplevel` for the repository root
- `git status --porcelain=v2 --branch -z --untracked-files=all` for the branch, upstream, counts, and files
- `git log -n 5` with NUL-separated fields for the commits
- `git rev-list @{upstream}..HEAD` for the commits not pushed yet, only when there is an upstream

Every call adds `--no-optional-locks`, so a refresh never holds `index.lock` while an agent commits, and `-c core.fsmonitor=false`, so a refresh never starts a repository's file system monitor hook. `LC_ALL=C` keeps messages parseable. Porcelain v2 with `-z` is stable across Git versions and leaves paths unquoted. A library was rejected because it would wrap the same command.

Each call has a 5-second timeout. A missing executable or Git's "not a git repository" answer becomes `none`; any other failure becomes `unavailable`. Simultaneous requests for one project share a run.

The response is a union: `{ kind: 'none' }`, `{ kind: 'unavailable' }`, or `{ kind: 'repository', ... }`. Files are cut to 200 on the server, with the total sent along. Parsing is a pure function, tested without Git.

### The repository is the one containing the project

The state covers the whole repository even when the project is a subdirectory, because commits and pushes are repository-wide. Paths are relative to the repository root, and the response carries that root so the client can open files.

### Poll while visible instead of watching

Watching the whole work tree would be costly and would need ignore rules. The section component polls every 5 seconds while it is mounted, and pauses while the page is hidden. It reloads at once when it mounts, when the page becomes visible, and on the project's existing `data:refresh` event. Collapsing the section, closing the panel, or leaving the Dashboard unmounts it, which stops the polling. The section body must therefore be rendered only while the section is open.

Whether the section is shown at all depends on the state, so the Outline Panel hides it until the first answer. The store loads once per project for that answer.

A pure `gitStatusCore.ts` decides which response applies: an answer for a project that is no longer active is dropped, and switching clears the state first.

### Git is a section of its own in the Outline Panel

When `related.kind` is `project-status`, the panel renders a `GitSection` in its own `ExplorerSection` between the outline and Project Setup. The related kind does not change, because both sections read stores. The branch and the ahead and behind counts sit in the section header so they stay visible when it is collapsed. The panel is a column in which only the Git section shrinks, so a long file list scrolls within the height left; the whole panel scrolls only when that falls below a minimum.

### Open the project folder, not the file in a project

Editor URLs carry a path and a line but no target window, so a file cannot be opened inside a chosen project. VS Code-based editors open a file in the window that already has its folder open, so the header offers a button that opens the registered project folder first. Preset URLs for the folder carry no line; the button is hidden while the setting copies paths.

## Risks / Trade-offs

- [Polling a very large repository is slow] → a shared run, a 5-second limit, and the next poll is scheduled only after the previous answer.
- [`--untracked-files=all` is slow with a large directory that is not ignored] → the same time limit; the section then says it is unavailable.
- [Ahead and behind counts go stale without a fetch] → accepted; contacting remotes could prompt for credentials.
- [Git refuses a repository owned by another user] → reported as unavailable.
