# Proposal

> **Demo sample.** This change exists only in the demo, to show work whose tasks are all done and that waits for its review. It is not a planned feature of OpenSpec WebUI.

## Why

A proposal can take one minute to read or twenty. Nobody can tell before opening it, so long documents get skimmed between two meetings instead of read.

## What Changes

- Show the estimated reading time in the header of specs and change documents.
- Count code blocks at half speed, because people scan them.

## Capabilities

### New Capabilities

- `demo-reading-time`: how the reading time is estimated and shown.

### Modified Capabilities

None.

## Impact

- Frontend only: one helper function and one line in the document header.
