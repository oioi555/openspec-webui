# Proposal

## Why

Operators work on several projects in parallel and lose track of work that is not committed or pushed yet; the WebUI shows nothing about Git. The Dashboard's right panel has room for the one kind of state that really differs per project.

## What Changes

- Add a **Git** section to the Dashboard's right panel, between the outline and Project Setup. It shows:
  - the branch, and how many commits it is ahead of and behind its upstream;
  - the latest commits, marking the ones not pushed yet;
  - the uncommitted files with their kind of change. Choosing a file opens it like any other local file.
- The section refreshes by itself while it is visible and hides for projects that are not in a Git repository.
- Add a read-only endpoint that reports the Git state of a project. The WebUI never changes the repository: no commit, push, or fetch actions.

## Capabilities

### New Capabilities
- `git-status`: Reads the Git state of a project without changing the repository and shows it in the Dashboard's Git section.

### Modified Capabilities
- `outline-panel`: The Dashboard tab supplies two related sections, Git and Project Setup, instead of one.

## Impact

- Server: a new module that runs `git`, `GET /api/git-status`, and shared types.
- Frontend: a Git status store, a Git section component, and the Outline Panel.
- Localized UI strings for all supported locales; README feature list.
- No new dependency. Git is optional: without it the section is hidden.
