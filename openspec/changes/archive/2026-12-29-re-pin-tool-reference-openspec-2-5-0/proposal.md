# Proposal

## Why

OpenSpec 2.5.0 bundles `skills` 1.11.0, where Goose and Zencoder moved from their own skill folders to the shared `.agents/skills`. The WebUI's tool reference still shows the old folders for both. It cannot be re-pinned yet: 1.11.0 also rewrote its agent table, and the maintenance workflow does not know the new layout, so it refuses to write.

## What Changes

- The maintenance workflow reads the agent table layout that `skills` uses since 1.11.0, where a global folder is a home-relative string or a small resolver function. It still reads the earlier layout, and still refuses a layout or folder expression it does not know.
- The tool reference is pinned to OpenSpec v2.5.0 and `skills` 1.11.0. Two of the 87 tools change; no tool is added or removed:

  | Tool | Repository folder | Machine-wide folder |
  |---|---|---|
  | Goose | `.goose/skills` → `.agents/skills` | `~/.config/goose/skills` → `~/.agents/skills` |
  | Zencoder | `.zencoder/skills` → `.agents/skills` | `~/.zencoder/skills` → `~/.agents/skills` |

  The Shared `.agents/skills` summary derives its tools from this data, so both appear there as well.
- The maintenance skill describes the new layout, and the README names 2.5.0 as the tested OpenSpec version.

The OpenSpec release notes do not mention the folder change. It was confirmed by running `openspec init --tools goose,zencoder` with 2.4.2 and 2.5.0 in both scopes: 2.5.0 no longer links the tools' own folders.

OpenSpec 2.5.0 needs no other WebUI work. It deprecates `tasks` in `openspec instructions apply --json`, which the WebUI does not call, and the JSON output of the commands it does call has the same shape as in 2.4.2.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tool-reference-maintenance`: the workflow reads both agent table layouts, and refuses any other.

## Impact

- **Maintenance scripts**: `scripts/tool-reference-sources.mjs` and its test.
- **Packaged data**: the three maintained files under `src/server/data/tool-reference/`, plus the server tests that assert them.
- **Docs**: `.agents/skills/update-tool-reference/SKILL.md`, `README.md`.
- **Not changed**: the tool-reference API shape, the UI, tool detection (neither tool is on its list), and the separately curated list of clients that read `.agents/skills`.
