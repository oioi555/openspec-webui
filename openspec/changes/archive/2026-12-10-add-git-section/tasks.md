# Tasks

## 1. Server

- [x] 1.1 Add the Git state types and a pure parser for porcelain v2 status and commit output; verify unit tests cover each kind of change, renames, spaces and Japanese names, no upstream, detached HEAD, no commits, and the 200-file limit
- [x] 1.2 Implement the read-only `git` runner with the lock, fsmonitor, locale, timeout, and shared-run rules; verify tests against temporary repositories cover uncommitted and unpushed work, no repository, missing Git, and a timeout, and that every call carries `--no-optional-locks`
- [x] 1.3 Add the project-scoped `GET /api/git-status`; verify an integration test where two projects each get their own state

## 2. Frontend

- [x] 2.1 Add the API call, `gitStatusCore.ts`, and a store that loads per project and polls while in use; verify unit tests cover dropped answers after a project switch, clearing on a switch, and pausing while the page is hidden
- [x] 2.2 Build the Git section (header with branch and counts, commits, files, clean and unavailable states) with strings in all seven locales; verify source-assertion tests for the states, opening files, and rows of deleted files
- [x] 2.3 Render it in the Outline Panel between the outline and Project Setup, only on the Dashboard, hidden without a repository, and with its body mounted only while open; verify `outlinePanel.test.ts`
- [x] 2.4 Add the Git section to the README feature list; verify the text matches the section
- [x] 2.5 Add an open-project button to the Git header that opens the registered project folder in the configured editor and is hidden while the setting copies paths; verify unit tests for the folder URL and a source-assertion test for the button

## 3. Integration

- [x] 3.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass
- [x] 3.2 Run a temporary server on a spare port with a temporary registry and repository, then commit and edit a file there; verify the endpoint follows and the commit meets no lock error

## Workflow follow-up

- Ask the operator to restart the dev server and check the Git section in the browser.
- Archive the change and commit it together after the operator approves.
