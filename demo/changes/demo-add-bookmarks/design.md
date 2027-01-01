# Design

## Context

See proposal.md for motivation. This is a demo sample, not a planned feature.

The Explorer Pane already has sections that open and close, with a count and a sort control. Settings that belong to one browser are kept in its local storage.

## Goals / Non-Goals

**Goals:**

- One click to bookmark a spec and one click to open it again.

**Non-Goals:**

- Bookmarks shared between people. They would need a file in the repository.
- Bookmarks for changes. Those are gone from the list once they are archived.

## Decisions

**Keep the bookmarks in the browser.** They describe what one person is working on, so they do not belong in the repository. Alternative: a list in `openspec/config.yaml`. Rejected, because every click would show up as an edit in Git.

**Store spec names, not paths.** A project can then move without losing its bookmarks. A name that no longer exists is not shown, but it is kept, because the spec may only be missing on the current branch.

## Risks / Trade-offs

- [The bookmarks are missing in another browser] → Accepted. A new list takes a few clicks.
