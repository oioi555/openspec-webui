# Proposal

> **Demo sample.** This change exists only in the demo, to show work that is planned but not started. It is not a planned feature of OpenSpec WebUI.

## Why

Some specs are opened again and again, and finding them in a list of more than fifty takes a search each time. Keeping the few that matter for the current work at hand would save that step.

## What Changes

- Add a bookmark button to the header of every spec.
- List the bookmarked specs in a section of their own at the top of the Explorer Pane.
- Keep the bookmarks per project, in the browser.

## Capabilities

### New Capabilities

- `demo-bookmarks`: how specs are bookmarked, listed, and remembered.

### Modified Capabilities

- `explorer-pane`: a Bookmarks section above Active Changes.

## Impact

- Frontend only. No change to the server or to the OpenSpec files.
