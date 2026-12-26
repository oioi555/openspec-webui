# Tasks

## 1. Watcher

- [x] 1.1 Add `src/watcher/file-watcher.test.ts` and list it in `scripts/test.mjs`. Cover a project below a dot folder, Other Files in active and archived changes, `config.yml`, and files that stay ignored. Verify that the new cases fail against the current watcher.
- [x] 1.2 Base the ignore rule on the path below the watched directory, and treat `config.yml` and files directly inside a change directory as relevant. Verify that the new tests pass.

## 2. Integration checks

- [x] 2.1 Run the server with a throwaway project below a dot folder. Verify that editing a spec, an Other File and `config.yml` sends `data:refresh` with the right entity, that the API then returns the new content, and that a swap file sends nothing.
- [x] 2.2 Run `npm test` and `npm run typecheck`, and verify that both pass.

## Workflow follow-up

- Archive the change after the user approves it, and commit the archive together with the implementation.
- After the push, confirm that the Ubuntu and Windows CI jobs pass.
