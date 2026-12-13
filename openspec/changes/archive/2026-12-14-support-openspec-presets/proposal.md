## Why

OpenSpec 2.4.0 adds presets: a YAML file holding a schema, context, rules, operations, and lifecycle actions, kept in a preset collection and linked from many projects through `presets:` in `openspec/config.yaml`. The WebUI handles none of it. Three things follow from that:

- A project's linked presets are invisible.
- Their lifecycle actions are missing from Lifecycle Actions, because `openspec lifecycle actions --json` reports them in a separate `presets[]` list that the server drops.
- A preset that cannot be loaded makes the whole lookup fail with a `preset_*` error, which the page mislabels as an invalid lifecycle config. Examples: the collection is not on this machine, or the download failed.

The tool reference is also still pinned to OpenSpec v2.3.0.

## What Changes

- Parse `presets:` from the project's config: each link's collection (`repo` with `sha`, or `path`) and the preset names under `use`. The first linked preset is the default for new changes.
- Add a **Presets** card to Project Setup, among the config item cards and before AI Context. It follows the same pattern:
  - a one-sentence header with a set/not-set badge and a "See OpenSpec docs:" line to the Presets guide;
  - in the body, the linked collections and presets, with the default marked;
  - a line on how a preset combines with the project's settings (the schema comes from the preset; context, rules, operations, and lifecycle come from the preset first, then the project);
  - a how-to line when nothing is linked.
- Lifecycle Actions also lists the actions of each linked preset, under the preset's name, after the project's own actions, and counts them in its badge and in the Dashboard summary.
- A preset problem reported by the CLI is shown on the Presets card with the CLI's message and fix, not as an invalid lifecycle config. The cases are a per-preset `error` in `presets[]`, or a `preset_*` status that fails the whole lookup. Lifecycle Actions then says it cannot list actions until the presets load. The Dashboard shows a warning notice that opens the Presets card.
- The item cards show what the default preset adds:
  - AI Context shows the preset's context, apart from the project's own. It comes from `openspec instructions create --json`, which returns the context new changes get, merged with the default preset's.
  - Artifact Rules and Workflow Schema, when the project sets none of their own, say the preset may set them instead of reading "Not set". No CLI command reports the merged rules, so their contents stay in the preset.
- Workflow Schema notes, when presets are linked, that new changes use the default preset's schema and that `schema:` applies to changes created without a preset.
- A pointer project shows no Presets card, as with AI Context, Artifact Rules, and Workflow Schema, because its Store's config links the presets.
- Re-pin the tool reference data to OpenSpec v2.4.1, the latest release. Expected: no tool or scope change; the skills package moves from 1.9.0 to 1.9.1.

## Capabilities

### New Capabilities

### Modified Capabilities
- `planning-context`: lifecycle actions include each linked preset's actions; a preset problem is reported as such, not as an invalid lifecycle config.
- `project-setup-view`: a Presets card; the Workflow Schema note with presets; the Dashboard counts preset actions and reports preset problems.

## Impact

- Server:
  - `src/parser/config-yaml.ts` and `src/parser/project.ts` (`presets` key line and links);
  - `src/server/lifecycle-actions.ts` (`presets[]`, `preset_*` status);
  - a new `src/server/preset-context.ts` and the `/api/preset-context` route (`openspec instructions create --json`);
  - `src/shared/types.ts`.
- Frontend:
  - `frontend/src/lib/types/api.ts` and `projectPlanningContext.ts`;
  - `projectSetupSummaryCore.ts` and `outlineEntries.ts`;
  - `PlanningContextSections.svelte` (Presets card, preset actions, schema note);
  - `openspecDocs.ts`, and messages in all seven locales.
- Tool reference data (`src/server/data/tool-reference/*.json`) re-pinned with `scripts/update-tool-reference.mjs`, plus the tests and README line that name the pin.
- Running `openspec lifecycle actions` already makes the CLI download linked preset collections that are not on the machine. The WebUI does not add new downloads.
