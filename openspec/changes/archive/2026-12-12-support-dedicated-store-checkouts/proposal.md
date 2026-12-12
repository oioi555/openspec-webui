# Proposal

## Why

OpenSpec 2.4.0 lets `store:` be a map, `{ id, checkout: shared | dedicated }`. With `checkout: dedicated`, each project directory (a Git worktree, a clone) plans in its own checkout of the store, bound with `openspec store bind`, so parallel agents no longer write the same planning files. The WebUI reads only the plain `store: <id>` string. A project using the map form loses its Store relationship on the Dashboard, and a dedicated project would be sent to the registered checkout, which is the one place its planning does not live.

## What Changes

- Read both forms of `store:`: a plain id, and a map with `id` and an optional `checkout`. A plain id and `checkout: shared` behave exactly as today.
- For a dedicated project, the Dashboard's Store line resolves the planning root through the OpenSpec CLI, which reads the project's binding (`openspec/.local/store-checkout.yaml`). It shows the bound checkout, and `Open planning Store` opens that checkout instead of the registered one.
- When the project has no binding, or the binding is broken, the Store line says so with the CLI's message and terminal guidance (`openspec store bind <path>`, or `unbind` then `bind`). The WebUI never binds, unbinds, or creates a checkout.
- A `store:` map the CLI rejects (unknown key or `checkout` value, no `id`) shows the CLI's `invalid_store_pointer` message instead of silently dropping the relationship.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `store-relationships`: pointer declarations accept the map form; the Dashboard routes a dedicated pointer project to its bound checkout and reports unbound, broken, and invalid declarations.

## Impact

- Parser: `store:` normalization in `src/parser/project.ts` and the relationship facts in `src/server/routes/api.ts`; shared and frontend types gain the checkout mode.
- Server: a project-scoped endpoint that runs `openspec context --json` in a dedicated project and reports the bound root or the CLI's error.
- Frontend: `storeHelpers.ts` and the Dashboard Store line; localized strings for all seven locales.
- Only dedicated projects need OpenSpec 2.4.0 or later. An older CLI rejects the map form, and the Store line shows that error.
- Out of scope: listing a repository's worktrees, presets, and the tool reference pin bump.
