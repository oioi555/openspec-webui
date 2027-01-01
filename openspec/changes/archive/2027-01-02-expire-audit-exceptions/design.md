# Design

## Context

See proposal.md for motivation.

- `npm audit --json` has a `fixAvailable` field for each affected package. It is `true` when an update within the declared ranges fixes every installed copy. It is an object when only a change outside the ranges would, and `false` when nothing would.
- Checked with npm 10.9.4, 11.19.0, and 12.2.3: `fixAvailable` is `true` for old packages with a fix in range, both direct and indirect ones. For `glob` today it is `{ "name": "@fastify/static", "version": "7.0.4", "isSemVerMajor": true }`, which is a downgrade.
- `glob` is installed for two reasons: `@fastify/static` 11.0.0 asks for `^14.0.0` and is the copy that users get, and five packages of the license tool ask for `^13` or `^14`.
- `@fastify/static` calls `glob` only with `wildcard: false`. The WebUI registers it without that option. Neither advisory's feature (`includeChildMatches: false`, a custom `ignore` object) is used by any installed caller.
- The check runs before every archive and in the release verification, not on every push.

## Goals / Non-Goals

**Goals:**

- Nobody has to remember an exception.
- The check goes red as soon as a fix can be installed.

**Non-Goals:**

- A scheduled job. The project archives changes often enough, and a job would run with nothing to report most of the time.
- Installing fixes automatically.
- Clearing the finding for users. Only a release of `@fastify/static` can do that.

## Decisions

**Use `fixAvailable === true`, not "anything but false".** The object form also stands for downgrades and breaking updates, as it does today. Counting it would end an exception that nothing can replace. A fix that exists only as a breaking update is caught by the 30 days.

**Fix the development copies, although an exception would cover them.** npm answers for all copies of a package together. As long as an old development copy has no fix in range, `fixAvailable` for `glob` would stay an object even after `@fastify/static` is fixed, and the exception would not end.

**Name the direct users of `glob` in `overrides`.** One entry below `generate-license-file` does not work with npm 10, which Node 22 and CI use: it ignores an override that deep, and `npm ci` rejects the lockfile. An entry for each of the five packages works with npm 10, 11, and 12. A global entry would also replace the copy below `@fastify/static` in this repository only, so the check would be green while users still get version 14.

**Thirty days, fixed in the script.** It is long enough for an upstream release and short enough to notice. A field per exception would invite long dates. The day count uses calendar days, and an approval may be one day in the future, because CI runs in UTC and the maintainer may be a day ahead.

**An ended exception is a failure, not a warning.** An unused exception is still only reported, because nothing is open then.

## Risks / Trade-offs

- [A release stops because an exception ended that day] → The output says what to do: install the fix, or ask the maintainer to approve it again.
- [npm changes the meaning of `fixAvailable`] → The 30 days still apply.
- [The override entries outlive their purpose] → The release skill lists them with the other entries to try without when `generate-license-file` gets a new version.
