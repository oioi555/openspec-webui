# Tasks

## 1. Server

- [x] 1.1 Add `PlanningRootConfigResult` to `src/shared/types.ts`. Add `src/server/planning-root-config.ts`, with `normalizePlanningRootOutput` and `readPlanningRootConfig(projectRoot, exec)`, which runs `openspec context --json`, takes the root and parses its `openspec/config.yaml`. Add unit tests for:
  - a shared root;
  - an unregistered Store;
  - an unbound dedicated checkout;
  - an unparsable Store config;
  - output that is not JSON.
- [x] 1.2 Add `GET /api/planning-root-config`. It answers `unavailable` without the CLI for a project with no pointer or an invalid one. Add an integration test with an isolated registered Store.

## 2. Client

- [x] 2.1 Add `getPlanningRootConfig` to `frontend/src/lib/api.ts` and to the project-header list, mirror the type, and add a client test.
- [x] 2.2 In `ProjectSetup.svelte`, load the Store config for pointer projects. Pass `storeConfig` and `storeProblem` to `PlanningContextSections`. Ask for the preset context when the Store's config links presets. Feed the outline.
- [x] 2.3 In `PlanningContextSections.svelte`:
  - derive `itemsContext` and use it for every item card, status, preset lookup and editor target;
  - show the item cards for a pointer project while its Store's config is shown, with a "Store team" badge in each item header;
  - update the in-Store note, naming the Store's `config.yaml` path, or the CLI's reason when the config is not shown.
  
  Add messages in 7 locales and source tests.

## 3. Verify

- [x] 3.1 Run `npm test`, `npm run typecheck` and `openspec validate --all --strict`, and confirm that the vite watch bundle contains the change. Probe the route against the sandbox Store for a shared pointer, an unbound dedicated pointer and an unknown Store.
