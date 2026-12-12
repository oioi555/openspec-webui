# Design

## Context

- `normalizePointerStoreId` accepts only a string, both in the project parser (`src/parser/project.ts`) and in the relationship facts that feed the Projects panel (`deriveProjectRelationshipFacts` in `src/server/routes/api.ts`). A map gives `null`, so the project looks unrelated to any Store.
- The Dashboard resolves a pointer by Store id from `openspec store list --json`. `Open planning Store` activates the project registered at that root, or adds it. In a dedicated project that root is the registered checkout, which OpenSpec 2.4.0 never uses for it.
- OpenSpec 2.4.0 keeps the binding in `openspec/.local/store-checkout.yaml` (`store`, `path`, `project`). Any root-resolving command run with `--json` in the project reports the result:
  - bound: `root: { path, source: "declared", store_id, binding }`;
  - otherwise `root: null` and a status entry with `code`, `message`, `fix`, and `recovery`. The codes are `store_checkout_unbound`, `store_checkout_binding_invalid`, `store_checkout_project_mismatch`, and `invalid_store_pointer` for a bad map.
- The file watcher ignores dotfiles, so it sends no event when a binding is written or removed under `openspec/.local/`.

## Goals / Non-Goals

**Goals:**
- One source of truth for a dedicated project's planning root: the CLI.
- Shared and plain pointers keep today's code path and cost.

**Non-Goals:**
- Showing which worktrees of a repository exist, or their bindings side by side.
- Marking a bound checkout with the `OpenSpec Store` header badge. Only registered roots get it today.

## Decisions

### Parse the map like the CLI does

A single normalizer returns the Store id and a checkout mode:
- `shared`: a plain id, a map with only `id`, or `checkout: shared`;
- `dedicated`: `checkout: dedicated`;
- `invalid`: any other map, such as one with an unknown key, an unknown `checkout` value, or no non-empty string `id`.

Shared and frontend types keep `pointerStoreId` and gain `pointerStoreCheckout: 'shared' | 'dedicated' | 'invalid' | null`. `null` means no `store:` was declared. Other non-string scalars stay `null`, as today. An invalid map keeps its `id` when it has a string one.

Keeping `pointerStoreId` leaves the Projects panel badge, the shared resolution, and their tests untouched. Replacing it with an object was rejected for that churn.

### Ask the CLI for the dedicated root instead of reading the binding

The new `GET /api/store-checkout` route is project-scoped. It runs `openspec context --json` in the project root through `execOpenSpec`, with the same 15-second timeout as lifecycle actions, and returns one of three answers:
- `{ kind: 'bound', storeId, path, binding }`;
- `{ kind: 'error', code, message }` from the first error status entry;
- `{ kind: 'unavailable' }` when the CLI is missing, times out, or prints something that is not this shape.

A pure function turns the CLI output into the answer and is tested without the CLI.

Reading `store-checkout.yaml` directly was rejected. The CLI also checks that the checkout exists and is healthy, that it belongs to the declared Store, that the binding was made for this directory, and that the project is not a nested Git checkout. Repeating those checks would drift from the CLI. `context` is the cheapest command that resolves the root and has no side effects.

The `fix` text is not sent. It is written for agents ("Stop and tell the user", "clone it into …"), so the WebUI shows the `message` and its own localized terminal guidance chosen by `code`:
- `store_checkout_unbound`: `openspec store bind <path>`;
- `store_checkout_binding_invalid`: `openspec store unbind`, then `openspec store bind <path>`, with a warning that the old checkout may hold uncommitted planning work;
- any other code: the message alone.

### Call it only when needed, and refresh without a watcher event

The Dashboard requests the dedicated root only when `pointerStoreCheckout` is `dedicated` or `invalid`. Shared projects never start a CLI process for it. The request runs when the Dashboard mounts, when the active project changes, on the project's `data:refresh` event, and when the page becomes visible. The last one covers a `bind` run in a terminal, which the watcher does not see. A stale answer for a project that is no longer active is dropped, as with lifecycle actions.

### Open the bound path, not the Store id

For a bound project, `Open planning Store` matches a registered project by canonical path against the bound checkout's path and activates it, or adds that path as a project. The existing lookup by Store id would find the registered checkout, so it is skipped for dedicated projects. The Store line shows the bound path, so two worktrees bound to differently named folders can be told apart.

## Risks / Trade-offs

- [A `context` call per Dashboard load of a dedicated project] → only dedicated and invalid declarations make the call; shared ones keep the file-only path.
- [A bind or unbind in a terminal is seen only on the next refresh, visibility change, or reload] → accepted; a watcher on `openspec/.local/` could see a checkout cloned inside it and would have to ignore it.
- [The default checkout location `openspec/.local/<store-id>` gives every bound checkout the same folder name] → the Store line shows the full path; Projects panel labels may repeat, as with any two folders of the same name.
- [A CLI older than 2.4.0 rejects the map form] → shown through the `invalid_store_pointer` path, with the CLI's message.
