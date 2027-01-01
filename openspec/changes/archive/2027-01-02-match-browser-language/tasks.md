# Tasks

## 1. One place for the browser language

- [x] 1.1 Let the startup use the existing mapping, including plain `pt` and `zh`, and verify it with a test that asks the compiled translation runtime, not only the helper, for `pt-PT`, `zh-TW`, `zh`, `de-AT`, `ko-KR` with `fr`, `it-IT`, and a saved language; verify that the test fails without the change
- [x] 1.2 Remove the library's own detection from `frontend/vite.config.ts` and `scripts/compile-i18n.mjs`, and verify that the compiled runtime no longer contains it in its order
- [x] 1.3 Remove the copy of the mapping from the inline script in `frontend/index.html`, and verify with a test that the page no longer reads the browser language and in the browser that `<html lang>` is set before the app is drawn

## 2. Integration check

- [x] 2.1 In a copy of the repository, run `npm test`, the type check, the build, and the demo build, and verify all pass without new warnings
- [x] 2.2 Open the built app and the demo in headless Chromium with each browser language from the spec, and verify the shown language, that a language chosen in Settings survives a reload, and that the console stays free of errors
- [x] 2.3 Run `openspec validate match-browser-language --strict` and verify it passes

## Workflow follow-up

- Ask the user before archiving.
- The published demo gets the fix with the next release, or earlier by starting the Demo workflow by hand.
