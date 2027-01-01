# Proposal

## Why

The Archive list and the Dashboard's Recent Activity order and date archived changes by the modification time of their files, not by the date they were archived. File times do not survive a clone or a copy: in a fresh clone of this repository all 153 dated archived changes show the day of the clone, and even in the original working copy 28 of them show a different day and 5 neighbouring pairs are in the wrong order. Operators cannot tell from the list which change was finished when.

File times were chosen in April 2026 because an archive date has no time, so changes archived on the same day lost their order. Using the archive date first and the file time only within a day keeps both.

## What Changes

- The Explorer ARCHIVE section, in `Date` order, lists archived changes by archive date, newest first. Changes archived on the same day keep today's order (latest file modification first).
- Archived changes show their archive date (`YYYY-MM-DD`) instead of a file modification datetime in the ARCHIVE section, in the Dashboard's Recent Activity, and in the header of the archived change's own page, so the three never disagree.
- Recent Activity places an archived change on its archive date among the active changes and specs.
- Rename `archive/update-dependencies-2026-10-03` to `archive/2026-10-03-update-dependencies-2026-10-03`. It is the only archived change without the date prefix the OpenSpec CLI adds.
- `Name` order, active changes, and specs stay as they are. The spec History section already works this way.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `change-browsing`: the ARCHIVE section's default order changes from file modification time to archive date; the archived change page shows the archive date.
- `spec-browsing`: an archived change's second line shows the archive date instead of the modification datetime.
- `dashboard-change-sorting`: Recent Activity orders and dates archived changes by archive date.

## Impact

- Server: the order of `archived` in `GET /api/changes` and in the parsed project data. No field is added or removed; `archivedDate` is already sent.
- Archive: one folder in this repository is renamed; its content stays.
- Frontend: the Archive section, the Dashboard's Recent Activity, and the change page header.
- No new dependency, setting, or translation.
