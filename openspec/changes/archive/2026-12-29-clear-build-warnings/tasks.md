# Tasks

## 1. Clear the warnings

- [x] 1.1 Pass the toast function from `App.svelte` to `copyToClipboard` and remove the on-demand import and the test-only global. Verify that `utils.test.ts` covers a successful and a failed copy, and that the build no longer prints `INEFFECTIVE_DYNAMIC_IMPORT`.
- [x] 1.2 Group the libraries and the translated messages into their own scripts in `frontend/vite.config.ts`, with a path pattern that also matches on Windows. Verify that no script exceeds 500 kB and that neither the production build nor the dev server's rebuild prints a warning.

## 2. Integration checks

- [x] 2.1 Run the full test suite, both type checks, `npm run check:audit` and `openspec validate --all --strict`, together with the finished `re-pin-tool-reference-openspec-2-5-0` change. In a browser on the built app, confirm that all scripts load, that copying a change name shows the success message, and that the console has no errors.

## Workflow follow-up

- Archive this change and `re-pin-tool-reference-openspec-2-5-0` after the user approves, commit each with its own implementation, and push both at once so that CI runs once.
