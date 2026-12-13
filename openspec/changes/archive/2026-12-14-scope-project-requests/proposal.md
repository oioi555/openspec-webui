## Why

Each browser window works on its own project and tells the server which one with the `X-Project-Id` header. The API client adds the header only for paths on a hand-kept list. Two project-scoped endpoints are missing from that list:

- `/api/store-checkout`, added for dedicated Store checkouts;
- `/api/path-status`, used to mark Markdown links whose target is missing.

Without the header, the server answers for its global default project, the one activated last in any window. With two windows on different projects, one window can show the other project's Store checkout or broken-link marks.

## What Changes

- The API client sends the active project with `/store-checkout` and `/path-status`, like the other project-scoped requests.
- A test reads the server routes that resolve a project and fails when the client would send one of them without the project. A new project-scoped route can then not be forgotten again.

## Capabilities

### New Capabilities

### Modified Capabilities
- `multi-project-sessions`: the browser client sends its project with every project-scoped request.

## Impact

- `frontend/src/lib/api.ts` (`shouldAttachProjectHeader`) and its tests.
- A guard test over `src/server/routes/api.ts`.
- No server or API shape change.
