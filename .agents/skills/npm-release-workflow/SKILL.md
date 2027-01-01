---
name: npm-release-workflow
description: Run the openspec-webui npm release workflow. Use this whenever the user wants to publish a new npm version, cut a release, bump the package version, verify a release candidate, or do the usual prepare → publish → release flow for this repository. Publishing runs in GitHub Actions via npm Trusted Publishing (OIDC) when a v<version> tag is pushed; this skill prepares the release commit and notes, pushes commit and tag, watches the workflow, and verifies the result.
---

Run the `openspec-webui` release flow with a fixed rule set.

Publishing happens in `.github/workflows/release.yml` on a `v*.*.*` tag push,
through npm Trusted Publishing (OIDC, no npm token, provenance automatic). The
assistant never runs `npm publish` in the normal flow.

## Core rule

Always treat releases as exactly these 3 phases:

- Phase 1: prepare (local: bump, licenses, verify, release notes, release commit)
- Phase 2: ship (push commit, wait for CI, push tag, watch the release workflow)
- Phase 3: verify (npm `latest` and GitHub Release)

Pause after Phase 1 and ask before pushing: pushing the tag is the irreversible
step that publishes to npm.

## When to use

"release it", "publish to npm", "cut a new version", "bump patch/minor/major and
release", "do the usual release flow", "prepare publish release".

This skill is repo-specific. Assume the package is `openspec-webui`.

## Repo defaults

- Package name: `openspec-webui`; version source of truth: `package.json`
- Tag format: `v<package.json version>` (plain `x.y.z`, no prerelease suffix)
- Release notes file: `.github/release-notes/v<version>.md` (committed in the release commit; the workflow fails before publishing without it)
- `prepublishOnly` runs `node ./scripts/verify-release.mjs` (dependency audit, licenses, build, test, typecheck, `npm pack` checks, packed CLI smoke test). It runs locally in Phase 1 and again in CI during `npm publish`.
- Dependency audit: `npm run check:audit` fails on every `npm audit` finding, in runtime or development dependencies, that is not listed in `scripts/audit-exceptions.json`. Add an entry (`id`, `reason`, `approvedOn`) only after the user approves that advisory. An entry ends by itself when npm can install a fix, or 30 days after `approvedOn`, and the check then fails: install the fix and remove the entry, or ask the user to approve it again with a new date. Never renew it on your own.
- `overrides` in `package.json` only clear audit findings below `generate-license-file` and `@tailwindcss/typography`. The `tar` entry and the `glob` entries for `@npmcli/map-workspaces`, `@npmcli/package-json`, `cacache`, and `npm-packlist` belong to `generate-license-file` too: npm 10 (Node 22, CI) ignores overrides that are scoped deeper. Do not override packages that users get, because that hides the version they install. When either tool gets a new version, remove its entries and reinstall; keep them out if `npm run check:audit` and license generation still pass.
- License generation: `node ./scripts/generate-licenses.mjs` (there is no `npm run licenses:generate`)
- Guards: `node ./scripts/release-guard.mjs --tag v<version>` checks tag = version, lockfile version, tag on `origin/main`, notes file present, and whether the version is already on npm
- Release workflow jobs: `guard` → `publish` (OIDC) → `github-release`
- The workflow also fails if regenerated `ThirdPartyNotices.txt` differs from the committed file
- Demo: `.github/workflows/demo.yml` builds the browser demo from the released commit and publishes it to GitHub Pages after the release workflow has succeeded. Its failure does not affect the release. To publish it by hand from `main`: `gh workflow run demo.yml`

## Trusted publisher setup (already done)

Only needed again if the npm trust config is lost or `release.yml` is renamed. The maintainer runs it, because it needs their 2FA:

```bash
npm trust github openspec-webui --file release.yml --repo oioi555/openspec-webui --allow-publish
npm trust list openspec-webui
```

- Use the CLI. Saving through the npmjs.com web form never worked.
- `--allow-publish` lets CI run `npm publish` directly; without it only `npm stage publish` is allowed.
- When there is no trust config, CI `npm publish` fails with `E404 ... PUT https://registry.npmjs.org/openspec-webui`.
- A new config expires unless it publishes within 2 days, so set it up right before releasing.

## Phase 1: Prepare

1. Read `package.json` for the current version. Use the user's bump type or explicit version; if none was given, ask.
2. `git status`; if unrelated dirty files exist, stop and ask. Confirm the branch is `main` and up to date with `origin/main`.
3. `npm version --no-git-tag-version <patch|minor|major|x.y.z>`
4. `node ./scripts/generate-licenses.mjs`
5. Verify: `npm test`, `npm run typecheck`, `npm run build`, then `node ./scripts/verify-release.mjs` (the authoritative gate; the earlier ones fail faster). If the audit fails, report the findings and ask; do not release around them.
6. Write the release notes to `.github/release-notes/v<version>.md` (format below).
7. Run `node ./scripts/release-guard.mjs --tag v<version> --skip-ancestry` (the commit is not on `origin/main` yet). It must pass and report the version is not on npm.
8. `git status`: only release files should change (`package.json`, `package-lock.json`, `ThirdPartyNotices.txt`, the notes file, intentional README/docs).
9. Commit: `git commit -m "chore(release): v<version>"` with only those files.
10. Report, then ask before Phase 2:

```md
## Prepare complete

- Current version: <old>
- Target version: <new>
- Verification: passed
- Release notes: .github/release-notes/v<version>.md
- Release commit: <sha>

Next: Phase 2 pushes main, waits for CI, and then pushes tag v<version>, which publishes to npm.
```

If any step fails, stop and show the failing command and error.

## Phase 2: Ship

Only after the user confirms.

1. `git push origin main` (main first; the workflow rejects tags not on `origin/main`).
2. Wait for CI on the release commit, including the Windows jobs and the macOS job, which starts after all others have passed. The release workflow does not check it: v2.1.0 was published while CI was failing.
   ```bash
   CI_ID=$(gh run list --workflow ci.yml --commit "$(git rev-parse HEAD)" \
     --json databaseId --jq '.[0].databaseId')
   gh run watch "$CI_ID" --exit-status
   ```
   If `CI_ID` is empty, wait a few seconds and query again. If CI fails, stop before tagging: nothing is published yet, so fix it in a new commit on `main` and wait for CI again.

   Exception: a macOS job that is `cancelled` with 0 steps never got a runner. GitHub gives up after about 15 minutes, and the code is not at fault. Rerun only that job, and wait again. If it happens a second time, ask the user whether to wait or to release without the macOS result.
   ```bash
   gh run view "$CI_ID" --json jobs \
     --jq '.jobs[] | select(.conclusion != "success") | "\(.name): \(.conclusion), \(.steps | length) steps"'
   gh run rerun "$CI_ID" --failed
   ```
3. `git tag v<version>` on the release commit (check it does not already exist: `git tag -l v<version>`), then `git push origin v<version>`.
4. Find and watch the run:
   ```bash
   RUN_ID=$(gh run list --workflow release.yml --event push --limit 20 \
     --json databaseId,headBranch,status \
     --jq '[.[] | select(.headBranch == "v<version>")][0].databaseId')
   gh run watch "$RUN_ID" --exit-status
   ```
   If `RUN_ID` is empty, the run has not registered yet; wait a few seconds and query again. Never fall back to the newest run of another tag.
5. On failure, show `gh run view <run-id> --log-failed` and stop. Typical causes:
   - `guard` failed → fix in a new commit only if the version is not yet on npm; never move a pushed tag without asking.
   - `publish` failed at the dependency audit → an advisory was published after Phase 1, and nothing was uploaded. Report it, then fix it or get it approved in a new commit; never move a pushed tag without asking.
   - `publish` failed with 403/404/ENEEDAUTH → trusted publisher fields on npmjs.com are wrong or missing (see setup). Fix them, then `gh run rerun <run-id> --failed`.
   - `github-release` failed → `gh run rerun <run-id> --failed`; re-runs skip the publish when the version is already on npm and skip an existing Release.

## Phase 3: Verify

```bash
npm view openspec-webui dist-tags.latest      # must print <version>
gh release view v<version> --json url,name     # must exist, name v<version>
```

Then check the demo run that the release started. If it failed, report it; the
release stays as it is, and the previous demo stays online.

```bash
DEMO_ID=$(gh run list --workflow demo.yml --event workflow_run --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$DEMO_ID" --exit-status
curl -s https://oioi555.github.io/openspec-webui/demo-data/version-status.json   # webui.currentVersion is <version>
```

Optionally confirm the provenance badge on https://www.npmjs.com/package/openspec-webui.

```md
## Release complete

- Version: <version>
- Tag: v<version>
- npm latest: <version> (published by GitHub Actions with provenance)
- GitHub Release: <url>
- Demo: https://oioi555.github.io/openspec-webui/ shows <version>
```

## Release notes format

English only. Rewrite commits into user-facing bullets; never paste raw commit
subjects. Drop internal noise (`sync specs`, `archive change`, `chore(release)`,
OpenSpec bookkeeping).

1. Previous tag: `git tag --sort=-v:refname | head -1` (before creating the new tag).
2. Commits: `git log "<previous>"..HEAD --pretty=format:"%s"`.
3. Sections in this order, omitting empty ones:
   - `## ✨ What's New` — `feat`
   - `## 🐛 Bug Fixes` — `fix`
   - `## 🔧 Maintenance` — dependencies, security, docs, release, internal
4. End with `**Full Changelog**: https://github.com/oioi555/openspec-webui/compare/v<previous>...v<version>`.
5. Never use `--generate-notes`; a maintenance-only release still uses the template.

Example:

```md
## ✨ What's New

- Add Explorer sorting controls

## 🐛 Bug Fixes

- Restore browser-local project selection after restart

## 🔧 Maintenance

- Publish releases from GitHub Actions with npm provenance

**Full Changelog**: https://github.com/oioi555/openspec-webui/compare/v2.0.0...v2.1.0
```

## Changing the workflows

Rehearse changes to `ci.yml` or `release.yml` on GitHub before they reach `main`. Nothing is published:

1. In a temporary clone, create a branch such as `test/<topic>` and make both workflows run on pushes to it. Keep the file name `release.yml`, because the trusted publisher is bound to it.
2. In `release.yml`, for the test branch only:
   - run the guard with `--tag v<latest released version>`, so the guard and GitHub Release jobs pass without creating anything;
   - remove the `if` that skips the publish job, and set an unpublished prerelease version with `npm version <x.y.z-dryrun.0> --no-git-tag-version`;
   - publish with `npm publish --access public --dry-run --tag dryrun-test --loglevel verbose`. This performs the real OIDC token exchange and skips the upload. Check the log for `oidc Successfully retrieved and set token`.
3. Before pushing the branch, check that every `npm publish` in it has `--dry-run`.
4. Watch both runs, confirm that npm and GitHub Releases are unchanged, and delete the branch.

## Manual fallback (only when OIDC publishing is broken)

Use only if the workflow cannot publish (for example npm or GitHub OIDC outage)
and the user explicitly chooses the fallback. Phase 1 is unchanged.

1. Hand off to the user; never run `npm publish`, `npm login`, or 2FA steps yourself:
   ```bash
   npm whoami        # if it fails: npm login
   npm publish       # from the committed release tree; prepublishOnly re-verifies
   ```
2. Ask a blocking question: `npm publish はどうなりましたか？` with options `Published / continue` and `Abort release`. Do not auto-continue or send reminders.
3. After `Published / continue`: push main and the tag. The release workflow then sees the version on npm, skips publishing, and creates the GitHub Release from the notes file. If the workflow itself is unusable, create it by hand:
   `gh release create v<version> --notes-file .github/release-notes/v<version>.md --title v<version>`

## Safety rules

- Never push the tag without the user's go-ahead after Phase 1.
- Never push the tag before `main` contains the release commit and CI has passed on it.
- Never move, delete, or re-push a tag that has been pushed without asking.
- Never add an `NPM_TOKEN` secret or a token to `.npmrc` for CI publishing.
- Never run `npm publish` in the normal flow; never perform interactive npm auth for the user.
- Never guess whether a run succeeded; use `gh run watch --exit-status` and Phase 3 checks.
- Never skip verification failures or the release notes file.
- If a step fails, stop at that phase and report the exact command and error.
