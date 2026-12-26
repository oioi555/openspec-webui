# Design

## Context

See proposal.md for the motivation. `createFileWatcher` passes regular expressions to chokidar's `ignored` option, and chokidar tests them against absolute paths. The summary watcher in `project-summaries.ts` already uses a function that works on the relative path, so the Projects panel keeps updating while the open project does not.

The parser shows every file directly inside a change directory as an Other File, and prefers `config.yaml` over `config.yml`.

## Goals / Non-Goals

**Goals:**

- Every file the app shows triggers a refresh when it changes.

**Non-Goals:**

- Polling for file systems without change events, such as Windows drives opened from WSL.
- Non-markdown files in subfolders of a change. The app does not show them.
- Changing the summary watcher. It needs only markdown task files and handles dot folders correctly.

## Decisions

- **Use one function for the ignore rule, based on the relative path.** It follows the pattern of `isIgnoredSummaryPath`. The tests run the real watcher on temporary folders, because the bug was in how the rule met chokidar's absolute paths.
- **Match the parser's rule for Other Files by location, not by extension.** An extension list would miss files the `Other` tab shows, such as `.txt` or files without an extension.
- **Allow only `.openspec.yaml` among dotfiles.** Editor swap files and `.DS_Store` would otherwise cause refreshes and notifications.

## Risks / Trade-offs

- [More files cause refreshes, and each refresh shows a notification] → The set is limited to files the app displays. The existing write-settle delay already drops short-lived temporary files.
