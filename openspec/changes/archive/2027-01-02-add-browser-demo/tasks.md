# Tasks

## 1. Seam in the frontend

- [x] 1.1 Route requests, the live connection, the address, and editor URLs through one replaceable module, and verify that the existing tests pass and that the normal build contains no demo code
- [x] 1.2 Move `searchOpenSpec` to a module without file access, and verify that the existing search tests pass and that a browser build can import it
- [x] 1.3 Use the base path for static links and keep the address unchanged in the demo, and verify by opening a build below `/openspec-webui/`

## 2. Data

- [x] 2.1 Write the two sample changes in `demo/changes/`, and verify with `openspec validate --strict`
- [x] 2.2 Write the recording script (temporary project, isolated home with three AI tools, real server, saved answers), and verify that it runs without touching the real home or the repository
- [x] 2.3 Replace machine paths and fail on leftovers, and verify with a unit test and by searching the output for the home folder and the user name

## 3. Demo

- [x] 3.1 Answer requests, search, and validation from the recorded data, and verify with unit tests, including one that every request in `api.ts` has an answer
- [x] 3.2 Say "not available in the demo" for actions that need the server or local files, and verify each in the browser
- [x] 3.3 Add the demo bar with its texts in seven languages, and verify in the browser in a wide and a narrow window and in both themes
- [x] 3.4 Add `npm run build:demo`, and verify in headless Chromium that all panels and tabs work from a plain file server below `/openspec-webui/`, with no console errors and no request to another address

## 4. Publishing and README

- [x] 4.1 Add `demo.yml` (after a successful release, and by hand), and verify its syntax and that its rights are limited to Pages
- [x] 4.2 Extend the release verification so that it rejects demo parts in the package, and verify with a package that contains one
- [x] 4.3 Rewrite the first lines of the README, link to the demo, and describe `build:demo` under Development, and verify the install link (the demo link is checked after publishing)
- [x] 4.4 Mention the demo in the release skill, and verify that it matches the workflow

## 5. Integration check

- [x] 5.1 Run `npm test`, the type check, the build, `npm run check:audit`, and `scripts/verify-release.mjs` in a clone, and verify all pass
- [x] 5.2 Run `openspec validate add-browser-demo --strict` and verify it passes

## Workflow follow-up

- Show the user the demo locally and the README text before asking to archive.
- Ask the user to turn on GitHub Pages, then push, publish by hand, and check the public page.
