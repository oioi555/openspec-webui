## Context

`fetchApi` adds `X-Project-Id` when `shouldAttachProjectHeader(path)` is true. The list is kept by hand. The server resolves the project with `resolveProjectContext`, falling back to the registry's active project when the header is absent. `getGitStatus` sends the header itself, because it asks about a given project.

Routes that call `resolveProjectContext`: `/project`, `/specs…`, `/changes…`, `/stats`, `/search`, `/validate`, `/lifecycle-actions`, `/preset-context`, `/git-status`, `/store-checkout`, `/path-status`. `/commands/availability` reads the header directly. Missing from the client list: `/store-checkout` and `/path-status`.

## Goals / Non-Goals

**Goals:**
- Every project-scoped request carries the window's project.
- A forgotten route fails a test.

**Non-Goals:**
- Changing the server's fallback to the global default project. Other clients, such as scripts, still rely on it.

## Decisions

- Add `/store-checkout` and `/path-status` to `shouldAttachProjectHeader`.
- Export `shouldAttachProjectHeader` for tests.
- Add a guard test. It reads `src/server/routes/api.ts` and collects each route whose handler calls `resolveProjectContext` or `readProjectIdHeader`. It then asserts that the client attaches the header for that path, or that the route is on an explicit list of callers that send it themselves (`/git-status`). Path parameters such as `:id` are replaced with a sample value.

## Risks / Trade-offs

- [The guard reads route source text] → It matches only `fastify.<method>('/api/…'` calls. A route written another way would be missed. Every route in the file uses this form today.
