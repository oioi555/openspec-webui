# Proposal

## Why

Two advisories for `glob`, published on 2026-12-30 and 2026-12-31, make the audit check fail. The copies that only the license tool uses can be fixed now. The copy below `@fastify/static`, which users get, cannot: its fix is on the upstream `v11.x` branch but not released, and the 12.0 prerelease drops Node 22.

The maintainer may approve an exception for such a case, but today an exception stays valid forever, even after a fix is out. An earlier list of "accepted" findings was forgotten exactly this way. Exceptions therefore have to end on their own.

## What Changes

- An audit exception stops counting when npm reports a fix that fits the declared version ranges.
- An audit exception stops counting 30 days after its approval. The maintainer can approve it again.
- The check says why an exception ended, and until when the remaining ones are valid.
- The development copies of `glob` move to 15.0.14 or later.
- `GHSA-ph72-6qx5-m2gq` (moderate) and `GHSA-w4g8-mp59-hhc3` (low) become exceptions, approved by the maintainer on 2027-01-02. The WebUI does not reach the affected code.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-distribution`: audit exceptions end when a fix is available or 30 days after approval.

## Impact

- `scripts/check-audit.mjs`, its tests, and `scripts/audit-exceptions.json`.
- `package.json` overrides for development dependencies, and `package-lock.json`. The ranges of the packages that users install do not change. `minimatch` moves to 11.0.33 in the lockfile, which `glob` 15 needs, so `ThirdPartyNotices.txt` changes in two version numbers.
- The release skill, which describes the audit check and the overrides.
- A release or an archive can now stop because an exception ended. This is intended.
