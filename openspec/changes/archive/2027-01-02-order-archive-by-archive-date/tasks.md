# Tasks

## 1. Shared order

- [x] 1.1 Add `compareArchivedChanges` in `src/shared/` with unit tests for day order, same-day order, equal times (name), and a missing archive date, register the test in `scripts/test.mjs`, and verify the new tests pass
- [x] 1.2 Use it in `src/parser/changes.ts` and `src/parser/spec-relations.ts`, add a parser test whose file times contradict the archive dates, and verify the new test fails without the change and that the existing History tests pass unchanged

## 2. Frontend

- [x] 2.1 Add a helper that returns an archived change's date label (archive date, or the formatted `lastModified`), with unit tests that also run under `TZ=America/Los_Angeles` and `TZ=Asia/Tokyo`, and verify they pass in both
- [x] 2.2 Sort the Archive section with the shared comparator in `Date` order, show the date label, and verify `Name` order is unchanged with a test
- [x] 2.3 Order Recent Activity by day and then by timestamp, show the date label for archived changes, and verify with unit tests for an old archive with new file times and an archive made today
- [x] 2.4 Show the date label in the header of an archived change's page, and verify an active change's page still shows its modification datetime

## 3. Archive folder

- [x] 3.1 Rename `archive/update-dependencies-2026-10-03` to `archive/2026-10-03-update-dependencies-2026-10-03` with `git mv`, and verify that every archived folder starts with a date and that nothing in the repository refers to the old path

## 4. Integration check

- [x] 4.1 In a copy of the repository, run `npm test`, the type check, and the build, and verify all pass without new warnings
- [x] 4.2 Open a fresh clone of this repository in the built app in headless Chromium and verify that the Archive section, Recent Activity, and an archived change's page all show archive dates, newest first
- [x] 4.3 Run `openspec validate order-archive-by-archive-date --strict` and verify it passes

## Workflow follow-up

- Ask the user before archiving.
- Commit and push together with `add-timeline-view` once both are implemented.
