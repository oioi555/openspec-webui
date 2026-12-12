# Tasks

## 1. Parse the store pointer

- [x] 1.1 Replace the string-only pointer normalizer with one that returns the Store id and `shared` / `dedicated` / `invalid` / `null`, and use it in the project parser and `deriveProjectRelationshipFacts`; verify unit tests cover a plain id, a map with only `id`, both checkout values, an unknown key, an unknown checkout value, a missing or empty `id`, and a non-string scalar
- [x] 1.2 Add `pointerStoreCheckout` to the shared and frontend types and carry it through the project and project-list responses; verify `npm run typecheck` passes and an existing parser or route test asserts the new field

## 2. Resolve the dedicated root on the server

- [x] 2.1 Add the store-checkout answer types and a pure normalizer for `openspec context --json` output (bound root with binding, first error status entry, anything else unavailable); verify unit tests use the 2.4.0 output for a bound project, `store_checkout_unbound`, `store_checkout_binding_invalid`, `invalid_store_pointer`, non-JSON text, and a root without `binding`
- [x] 2.2 Add the runner on `execOpenSpec` with a 15-second timeout and the project-scoped `GET /api/store-checkout`; verify a route test with a stubbed CLI for the bound, error, and missing-CLI cases

## 3. Dashboard Store line

- [x] 3.1 Add the API call and a pure helper that decides the Store line state from the pointer, its checkout mode, the store list, and the store-checkout answer; verify unit tests cover shared resolution unchanged, bound dedicated, unbound, broken, invalid, unavailable, and a dropped answer after a project switch
- [x] 3.2 Request the answer on mount, project switch, `data:refresh`, and page visibility, only for `dedicated` or `invalid` declarations; verify a source-assertion test that shared pointers never call the endpoint
- [x] 3.3 Render the dedicated states on the Store line (dedicated mark and bound path, CLI message, terminal guidance by code with the docs link, no open action when not bound) with strings in all seven locales; verify source-assertion tests for each state and that no bind, unbind, or checkout action exists
- [x] 3.4 Make `Open planning Store` open the bound checkout by path for a dedicated project, activating a registered project at that path or adding it; verify unit tests that the registered checkout is never chosen for a dedicated project

## 4. Integration

- [x] 4.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass
- [x] 4.2 With an isolated OpenSpec registry (`XDG_*` in the scratchpad), set up a Store, a dedicated project, and a bound checkout, then run a temporary server on a spare port with a temporary WebUI registry; verify the endpoint reports bound, then unbound after `openspec store unbind`, then broken after the checkout is moved

## Workflow follow-up

- Ask the operator to restart the dev server and check the Store line in the browser.
- Archive the change and commit it together after the operator approves.
