# Design

## Context

See proposal.md for motivation.

- All requests go through `fetchApi` in `frontend/src/lib/api.ts`, and the live connection through `frontend/src/lib/websocket.ts`. Nothing else talks to the server.
- Search runs on the server. `searchOpenSpec` itself only reads parsed data, but it lives in `src/parser/index.ts`, which imports file access.
- The specs and archived changes are 3.7 MB of text, about 1 MB compressed.
- Active changes are ignored by Git here and are archived when done, so a build from the repository has none.
- `openspec init --tools claude,codex,antigravity-cli` in an isolated home sets up three tools without touching the real one. The WebUI then offers `/openspec-…` for Claude Code and Antigravity CLI (shown as Antigravity) and `$openspec-…` for Codex. Gemini CLI is not used, because Google replaced it with Antigravity CLI in 2026.
- GitHub Pages serves the site below `/openspec-webui/`, while the WebUI assumes `/`.
- By default the `github-pages` environment accepts deployments from the default branch only, not from a tag.

## Goals / Non-Goals

**Goals:**

- One frontend. The demo must not become a second app that has to be kept in step.
- The recorded data always has the shape the real server sends.

**Non-Goals:**

- Deep links into the demo. The address stays the same while using it.
- Simulated live updates or AI output.

## Decisions

**Record a real server instead of writing demo data.** A script prepares a temporary project (this repository's `openspec/`, the sample changes, and a small Git history), starts the built server on it with an isolated home, and saves the answers to the same requests the frontend makes. New fields appear in the demo without extra work. Alternative: parse the files in the browser. Rejected, because the parser, Git, and the OpenSpec CLI need a server.

**Replace one module at build time.** `frontend/src/lib/platform.ts` holds everything the app asks of the place it runs in: requests, the live connection, the address bar, editor URLs, and the address of static files. The demo build swaps it for `frontend/src/demo/platform.ts` through a Vite alias, so the normal build contains no demo code and no check at run time. The demo's requests are answered with recorded files, and its socket answers the binding message and then stays quiet. A test fails when other code reaches for the server or the address on its own.

**Say "not available" with status 501.** The demo answers such a request with 501 and its message, and also shows it as a toast. The folder browser of Add Project hides the server's messages on purpose, so it shows them for 501 only. The local server never sends 501.

**Keep the demo texts out of the message catalog.** The installed app ships the whole catalog. The four demo texts are in `frontend/src/demo/texts.ts`, typed so that a missing language fails the type check.

**Load data when it is needed.** Lists are one file each, and every spec and change has its own file. The text for the search is loaded with the first search. Opening the demo then costs little more than the app itself.

**Move the search into its own module.** `searchOpenSpec` moves from `src/parser/index.ts` to `src/parser/search.ts` without file access. Server and demo run the same code, so the results are the same.

**Two sample changes in `demo/changes/`.** They are complete, valid OpenSpec changes with a `demo-` prefix. The recording sets their dates shortly before the build, so they look current. Their names and proposals say that they are samples, so nobody reads them as a roadmap.

**Neutral paths.** The recording replaces the temporary project and home paths with `/home/you/...` and then searches the output for the real ones. A hit fails the build. One archived spec carried a maintainer's path in a patch leftover that repeated another file; the leftover is removed from the archive.

**Keep the address unchanged.** In the demo the app does not write tab paths into the address. GitHub Pages would answer them with "not found" after a reload. Since the address stays the same, Vite's base path can be relative, and the demo works below any address, including a fork's.

**Publish from a workflow of its own.** `demo.yml` runs when the release workflow has succeeded, checks out the released commit, builds, and deploys. Such a run belongs to the default branch, which the Pages environment accepts. It can also be started by hand. Its failure cannot reach the release, and it has only the rights that Pages needs.

**README.** The first lines become:

> OpenSpec WebUI is where you check what your AI wrote and hand the next step to any AI tool.
>
> It shows the specs, changes, and tasks of your OpenSpec projects in the browser, validates them, and copies the next command in the spelling of the tool you use next. It never runs an agent itself. That is on purpose: you can plan with one AI tool, implement with another, and verify with a third.
>
> **[Try the demo in your browser](https://oioi555.github.io/openspec-webui/)**, no install needed.

The screenshot and the feature list stay.

## Risks / Trade-offs

- [A new request in the frontend has no recorded answer] → A unit test compares the requests in `api.ts` with the ones the demo answers, so this fails in CI and not on the public page.
- [The recording needs the OpenSpec CLI] → The workflow installs the version that the README names as tested, read from the pinned tool data.
- [The build needs Linux or macOS] → Windows paths would need their own replacement rules, and nobody has to build the demo to work on the WebUI. The script says so and stops.
- [The demo is public] → It contains only this public repository's content and the samples. The path check covers the rest.
- [The README links to the demo before it is online] → The demo is published by hand and checked before the README is pushed.

## Migration Plan

1. Implement and check the demo locally.
2. The maintainer turns on GitHub Pages with GitHub Actions as the source.
3. Push, start the workflow by hand, and check the public page.
4. Releases publish it from then on. Turning Pages off removes the demo without any effect on the package.
