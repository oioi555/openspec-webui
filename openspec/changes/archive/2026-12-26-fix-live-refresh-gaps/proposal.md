# Proposal

## Why

The browser does not refresh in two cases, and nothing tells the user why:

- When the project lies below a folder whose name starts with a dot, such as `~/.config/app/` or `.claude/worktrees/task/`, the watcher ignores the whole project. The dotfile rule looks at the full path instead of the part below `openspec/`.
- Files shown in a change's `Other` tab, such as `notes.json`, and a project configured with `config.yml` are displayed but not watched.

## What Changes

- Apply the dotfile and `node_modules` rules only to the path below the watched `openspec/` directory.
- Refresh when a file directly inside a change directory changes, whatever its extension. This includes `.openspec.yaml`, which the `Other` tab shows.
- Refresh when `config.yml` changes, the same as `config.yaml`.
- Files that the app does not show stay ignored, so they cause no extra refresh or notification.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `live-refresh`: which files are relevant, and where the ignore rules apply.

## Impact

- `src/watcher/file-watcher.ts` and a new test file for it.
- No API, message format or frontend change.
