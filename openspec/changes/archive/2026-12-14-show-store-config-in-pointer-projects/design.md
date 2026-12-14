# Design

## Context

- **Project Setup today:** Project Setup renders the planning items in `PlanningContextSections.svelte` from the active project's parsed config (`project.value.planningContext`). For a pointer project (`isPointerProject`), a `planningStore` prop hides the item cards and shows a note naming the Store. Lifecycle Actions come from `openspec lifecycle actions --json`, which already resolves through the Store.
- **Where the planning root is:** `openspec context --json`, run in the project, reports where planning happens:
  - `{ root: { path, source: 'declared', store_id } }` for a shared or a bound dedicated Store checkout;
  - for a dedicated checkout, the bound path;
  - `{ root: null, status: [{ severity: 'error', code, message }] }` when the Store is not registered (`no_registered_stores`, an unknown id) or a dedicated checkout is not bound (`store_checkout_unbound`).
  
  `src/server/store-checkout.ts` already runs this command for the binding.
- **Reading a config:** `parseProject(openspecPath)` reads `config.yaml` into a parsed planning context, with the source path, key lines, preset links and operation guidance.
- **Preset context:** `openspec instructions create --json` returns the preset context for new changes. Run in a pointer project, it resolves through the Store.

## Goals / Non-Goals

**Goals:**
- A pointer project's Project Setup shows the Store's planning items, read-only, marked as the Store's.
- Fall back to today's note, with the CLI's reason, when the Store cannot be resolved.
- No CLI call on polling paths, and none for projects without a `store:` pointer.

**Non-Goals:**
- Showing `references:` Stores' configs. They are read-only context, not the planning root.
- Watching the Store's files. The Store's config is read again whenever the project data refreshes or Project Setup opens, not when only the Store's file changes.
- Writing anything to the Store or the project.

## Decisions

### One project-scoped route answers with the parsed Store config

`GET /api/planning-root-config` resolves the project context.

- **Without a pointer:** when the project has no `store:` pointer, or an invalid one, it returns `{ status: 'unavailable' }` without running the CLI.
- **With a pointer:** otherwise, `readPlanningRootConfig(projectRoot, exec)` in a new `src/server/planning-root-config.ts` does the work:
  - it runs `openspec context --json` with a 15 s timeout;
  - it takes `root.path` and `root.store_id`;
  - it parses `<root>/openspec/config.yaml` with `parseProject(join(root, 'openspec'))`.
- **What it returns:**
  - `{ status: 'ok', storeId, rootPath, planningContext }` for a parsed config;
  - `{ status: 'error', code, message }` for the first CLI error entry. An unparsable Store config gets the code `store_config_invalid`, with its first parse error as the message;
  - `{ status: 'unavailable' }` for anything else, such as a missing CLI or output that is not JSON.

The path joins the client's project-header list. The existing guard test fails otherwise.

Alternative considered: use the WebUI's Store discovery (`/api/stores`) to find the registered Store root. Rejected, because it cannot follow a dedicated checkout's binding, and the CLI is the authority on root selection.

### Project Setup swaps the source of the item cards

- **Loading:**
  - `ProjectSetup.svelte` loads the Store config with `createLatestAnswerLoader`, whenever `project.value` changes and the project is a pointer project; otherwise it clears it.
  - The preset context is now also wanted for a pointer project whose Store config links presets. The same CLI call resolves through the Store.
- **The cards:**
  - `PlanningContextSections.svelte` gets `storeConfig` (`{ storeId, rootPath, planningContext } | null`) and `storeProblem` (`{ code, message } | null`).
  - A derived `itemsContext` is the project's own parsed config for a project without a pointer, and `storeConfig.planningContext` for a pointer project.
  - Every item card, status, preset lookup and editor target reads `itemsContext` instead of the project's own config. The Planning Context card keeps the project's own file and its parse errors.
- **Marking the Store's values:** while the Store's config is shown, each item header gets an outline badge, "Store team". The note in the Planning Context card says that the sections come from that Store's `config.yaml` and names its path.
- **Without the Store's config:** the note keeps today's text, and adds the CLI's message when there is one.
- **The outline:** `getShownPlanningSubsections` treats a pointer project like an own config once the Store's config is shown. The outline then lists the same item sections.

### Open in editor

The cards' targets come from `itemsContext.source.path` and its key lines, so the buttons open the Store's `config.yaml`. That is the file that holds the values.

## Risks / Trade-offs

- [The Store's config changes while Project Setup is open] → It refreshes on the next project refresh or when Project Setup reopens. The design notes this as a non-goal; watching another repository is out of scope.
- [`openspec context` takes about a second] → It runs once per load, only for pointer projects, and later answers replace earlier ones.
- [An operator might edit the Store's config without noticing] → Every card carries the "Store team" badge, and the note names the file.
