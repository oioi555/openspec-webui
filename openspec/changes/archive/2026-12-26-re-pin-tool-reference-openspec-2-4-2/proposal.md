# Proposal

## Why

OpenSpec 2.4.2 bundles `skills` 1.10.1. Since 1.10.0, that package keeps its agent table in `src/agents/definitions.ts` instead of `src/agents.ts`. The maintenance workflow still fetched the old path, got a 404, and correctly refused to write, so the tool reference could not be pinned to 2.4.2 or any later release.

## What Changes

- The maintenance workflow fetches the agent table from the path that the bundled `skills` version uses: `src/agents/definitions.ts` from 1.10.0, `src/agents.ts` before. It picks the path from the version instead of trying one path after the other, so a table that moves again is still reported as unavailable.
- The tool reference is pinned to OpenSpec v2.4.2 and `skills` 1.10.1. No tool, path or scope support entry changes; only the source metadata does.
- The maintenance skill and the README name the new path and the tested OpenSpec version.

OpenSpec 2.4.2 needs no other WebUI work. Its only change under `src/` is a shorter Explore skill, and the JSON output of the commands compared with 2.4.1 has the same shape.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tool-reference-maintenance`: the agent table location follows the bundled `skills` version, and the candidate scenario no longer names a fixed file.

## Impact

- **Maintenance scripts**: `scripts/tool-reference-sources.mjs` and its test.
- **Packaged data**: source metadata in the three maintained files under `src/server/data/tool-reference/`, plus the server tests that assert it.
- **Docs**: `.agents/skills/update-tool-reference/SKILL.md`, `README.md`.
- **Not changed**: the tool-reference API shape, tool detection and the UI.
