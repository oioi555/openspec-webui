# Proposal

## Why

A project whose `config.yaml` points to a Store (`store: team`) plans in that Store. The Store's config supplies its AI context, artifact rules, operation guidance, workflow schema and presets. Today, Project Setup for such a project only says that these come from the Store's config and asks the operator to open the Store to see them. To check what the AI gets while working in this project, the operator must switch to the Store or open its file.

The OpenSpec CLI already knows where the project's planning root is. `openspec context --json` reports it for both a shared Store checkout and a dedicated one bound to this folder. The WebUI already has a parser for a `config.yaml`. Putting the two together lets Project Setup show the Store's settings in place.

## What Changes

- **Server:** a project-scoped `GET /api/planning-root-config` answers only for a project with a `store:` pointer:
  - it asks the CLI for the planning root (`openspec context --json`);
  - it parses that root's `openspec/config.yaml` with the existing parser;
  - it returns the Store id, the root path and the parsed planning context;
  - otherwise it returns why it could not, for example that the Store is not registered or that a dedicated checkout is not bound.

  It is read-only and runs the CLI once per load, not on every poll.
- **Project Setup, for a pointer project:**
  - it shows the Presets, AI Context, Artifact Rules, Operation Guidance and Workflow Schema sections from the Store's config, each marked as coming from Store `team`;
  - the open-in-editor buttons open the Store's `config.yaml`;
  - when the Store cannot be resolved, it keeps today's note naming the Store, with the CLI's reason.
- **Presets on the Store:** when the Store's config links presets, AI Context shows the preset part as it does for a project's own config. The context comes from the same CLI call, which resolves through the Store.
- **Outline:** the outline lists these sections for a pointer project when the Store's config is shown.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-setup-view`: a pointer project shows its Store's config items instead of only a note.

## Impact

- **Server:**
  - a new `src/server/planning-root-config.ts`;
  - `src/server/routes/api.ts`;
  - `src/shared/types.ts`.
- **Frontend:**
  - `frontend/src/lib/api.ts`, including the project header list;
  - `types/api.ts` and `projectPlanningContext.ts`;
  - `views/ProjectSetup.svelte` and `components/project-setup/PlanningContextSections.svelte`;
  - messages in 7 locales.
- **Not changed:** the Store's own files. Nothing is written.
