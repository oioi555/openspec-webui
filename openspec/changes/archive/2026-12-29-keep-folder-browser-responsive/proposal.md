# Proposal

## Why

Opening the add-project dialog can freeze the whole WebUI for half a minute. The server looks for `openspec/` in each listed folder, one after another, with calls that block every other request. One network folder that answers slowly is enough. With a Google Drive mount in the home folder, that single check took 28 seconds, while each of the other 49 folders took at most 2 ms. The full test suite browses the real home folder and hit its 60-second limit for the same reason.

Projects on a slow drive freeze the server as well, for as long as one answer of the drive takes. The main cause is starting `git` or `openspec` in the project folder: Node stops everything else until the new process has entered that folder. Two existence checks block in the same way: whether a registered project still has its `openspec/` folder, made at start and when a project is added, and whether a worktree's bound Store checkout exists. None of this depends on the operating system or on the kind of drive.

## What Changes

- The server lists folders without blocking, so other pages and live refresh keep working while a folder is slow.
- Folders are checked for `openspec/` side by side, and the list is returned after at most one second. A folder that has not answered by then is listed without the OpenSpec mark. It can still be opened and added.
- Unfinished checks are limited to two at a time, and a folder that is still being checked is not checked again. Otherwise several slow folders could use up the few threads Node has for file access, and the server would stall again. The price is that while two folders hang, other folders in the list may lack the mark as well.
- Before `git` or `openspec` is started in a folder, the server waits for that folder without blocking. The drive then answers the start itself from its cache. If the cache expires in that very moment, the start can still block for one answer.
- The checks for a registered project's `openspec/` folder and for a bound Store checkout no longer block either. Their results stay the same.
- The browse test uses a temporary home folder. With the real one, a slow drive kept the test process from ending, and the suite failed after 60 seconds.
- Not included: opening a slow folder itself. It still takes as long as the folder needs, with the existing loading indicator, but it no longer blocks anything else. Starting the WebUI also still waits until the last opened project has been read.

The API response keeps its shape.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-selector-ui`: the directory browser lists folders within a time limit, even when one of them is slow.
- `project-progress-summaries`: a slow project folder does not hold up other requests.
- `git-status`: a slow repository or Store checkout does not hold up other requests.
- `openspec-cli-invocation`: starting the CLI in a slow folder does not hold up other requests.

## Impact

- `src/server/routes/api.ts`: the `/api/fs/browse` route, with the listing moved to its own module and test.
- `src/server/launch-command.ts` (new), used by `src/server/openspec-cli.ts` and `src/server/git-status.ts`: waits for the folder, then starts the command.
- `src/server/project-summaries.ts`, `src/server/worktree-store-checkout.ts`: the two existence checks.
- Users with a network folder in the folder they browse: the list appears in about a second instead of after the slow folder answers.
