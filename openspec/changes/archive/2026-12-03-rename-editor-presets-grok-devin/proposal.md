# Proposal

## Why

Two editors in the "Open files with" preference were renamed:

- Cursor is now Grok Build. The desktop app still registers the `cursor` URL scheme.
- Windsurf is now Devin Desktop. The app registers `devin` as its URL scheme. `windsurf` is only kept as a transitional handler and is not guaranteed on every platform.

The settings still show the old names, and the Windsurf option still opens `windsurf://` links. These links will stop working once the transitional handler is dropped.

## What Changes

- Show the Cursor option as "Grok Build (formerly Cursor)". It keeps opening `cursor://file/<path>:<line>`.
- Show the Windsurf option as "Devin Desktop (formerly Windsurf)". It now opens `devin://file/<path>:<line>` instead of `windsurf://`.
- Keep the stored preference values `cursor` and `windsurf`, so existing browser settings keep working without migration.
- Not included: OpenSpec tool names and tool reference data, which follow upstream OpenSpec; and new editor options.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `settings-view`: the "Open files with" choices use the new editor names.
- `markdown-links`: the Devin Desktop choice opens `devin://` links.

## Impact

- `frontend/src/lib/components/layout/SettingsView.svelte`: editor labels.
- `frontend/src/lib/markdownLinks.ts`: URL scheme for the `windsurf` preset.
- Tests in `frontend/src/lib/markdownLinks.test.ts` and the Settings tests.
- No server, API, or stored-data change.
