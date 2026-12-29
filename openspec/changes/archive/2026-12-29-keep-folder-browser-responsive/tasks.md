# Tasks

## 1. Folder listing

- [x] 1.1 Move the folder listing of `/api/fs/browse` to its own module, using asynchronous file access, a one-second limit for the `openspec/` checks, at most two unfinished checks, and one shared check per folder. Verify with tests that replace the check: a check that never answers leaves its folder unmarked and the others marked, a second listing starts no second check, and no more than two checks run at once.
- [x] 1.2 Use the module in the route, and verify that the existing browse tests pass unchanged: hidden folders, missing path, path that is a file, and default home folder.

## 2. Registered projects and Store checkouts

- [x] 2.1 Check a registered project's `openspec/` folder and a bound Store checkout without blocking, and close a summary watcher that is created only after the server closed. Verify with tests for the late watcher and for a missing folder, and with a test that no server module other than the start-up code uses blocking file access.
- [x] 2.2 Start `git` and `openspec` through one shared launcher that first waits for the working folder without blocking. Verify with tests that the command starts only after the folder has answered, runs in that folder, and still reports a missing folder as a command error, and that no other server module starts commands directly.
- [x] 2.3 Start the server with a registered project on a simulated slow drive, open the project, and read its Git status and lifecycle actions after the drive's cache has expired, before and after the change. Verify that the old code holds up other requests for as long as one answer of the drive takes, and the new code does not.

## 3. Integration checks

- [x] 3.1 Browse a home folder that contains a slow network mount, right after its cache has expired. Verify that the list arrives in about one second and that another request is answered meanwhile. Confirm the same in the add-project dialog in a browser.
- [x] 3.2 Let the browse test use a temporary home folder. Verify that the integration tests no longer touch a slow drive in the home folder.
- [x] 3.3 Run the full test suite, both type checks, `npm run check:audit`, the production build and `openspec validate --all --strict`, together with the finished `re-pin-tool-reference-openspec-2-5-0` and `clear-build-warnings` changes.

## Workflow follow-up

- Archive the three changes after the user approves, commit each with its own implementation, and push them at once so that CI runs once.
