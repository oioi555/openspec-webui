# Proposal

## Why

Every frontend build, and every rebuild of the dev server, prints two warnings. Neither affects the running app, but they look like something is broken, and they would hide a new warning that matters.

- `chunks are larger than 500 kB`: all of the app, its translated messages and its libraries end up in one 818 kB script.
- `INEFFECTIVE_DYNAMIC_IMPORT`: `copyToClipboard` loads `svelte-sonner` on demand, while ten other modules import it directly, so nothing is deferred. The on-demand import was only there because Node cannot load the package's `.svelte` files in tests.

## What Changes

- The build writes the libraries and the translated messages to their own scripts. In a trial build the largest script is 381 kB, below the limit. The limit itself stays as it is.
- `App.svelte` passes the toast function to `copyToClipboard` at startup. The on-demand import goes away, and so does the global variable that tests used to replace it.
- Not included: loading views on demand. The scripts come from the local server, so it would add complexity without a noticeable gain.

What the user sees does not change, including the message after copying.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Only the build output and an internal import change, so the change sets `skip_specs: true`.

## Impact

- `frontend/vite.config.ts`: script grouping.
- `frontend/src/lib/utils.ts`, `frontend/src/lib/utils.test.ts`, `frontend/src/App.svelte`: how the toast function reaches `copyToClipboard`.
