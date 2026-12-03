# Design

## Context

- Links to local files are opened with `<scheme>://file/<encoded path>:<line>`. The scheme comes from a fixed map keyed by the stored preference value (`vscode`, `cursor`, `windsurf`, `vscodium`, `antigravity`, `zed`).
- The preference is stored in the browser's local storage under the `openFilesWith` key. Unknown values fall back to copy path.
- The schemes were checked against the installed apps:
  - Grok Build 3.32.24: `product.json` `urlProtocol` is `cursor`, and the URL handler registers `x-scheme-handler/cursor`.
  - Devin Desktop 1.141.2: `urlProtocol` is `devin`. Its Linux URL handler registers both `x-scheme-handler/devin` and `x-scheme-handler/windsurf`.

## Goals / Non-Goals

**Goals:**
- Show the current product names, with the former name for recognition.
- Open Devin Desktop through the scheme the app itself declares.
- Keep every existing saved preference working.

**Non-Goals:**
- Renaming the stored preference values or migrating stored settings.
- Changing OpenSpec tool names, tool IDs, or the tool reference data.
- Adding `grok` or other new schemes. Grok Build does not register one.

## Decisions

### Keep the stored values, change only labels and the scheme
- `cursor` and `windsurf` remain the stored values. Only the display label and the `windsurf` → `devin` scheme change.
- Why not rename the values to `grok-build` / `devin`: saved settings would fall back to copy path unless a migration is added, for no user-visible gain.

### Use `devin://` for Devin Desktop
- `devin` is the scheme in the app's own `product.json`. `windsurf` is a transitional extra that may be absent on macOS or Windows, or removed later.
- Why not keep `windsurf://`: it depends on a compatibility handler with no guarantee.

### Label format "<New name> (formerly <Old name>)"
- This matches how OpenSpec names Devin Desktop and helps users who still look for the old name.
- Labels stay untranslated product names, like the other editor labels.

## Risks / Trade-offs

- [An older Windsurf install registers only `windsurf`] → Users can update the app, or use a custom template `windsurf://file/{path}:{line}`.
- [Devin Desktop handles `devin://file/...` differently from the VS Code convention] → Verify in a browser that the generated URL is `devin://file/<path>:<line>`, and ask the operator to confirm the app opens the file at the line.
