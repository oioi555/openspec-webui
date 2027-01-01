# Design

## Context

See proposal.md for the motivation and the measurements.

`Change.archivedDate` is already parsed from the folder name and sent in change summaries. Archived changes are sorted in three places with three different comparisons:

- `src/parser/changes.ts` sorts the parsed list by `lastModified`, then name.
- `archive-explorer-section.svelte` sorts again by `lastModified`, then visible name.
- `src/parser/spec-relations.ts` sorts the spec History by `archivedDate`, then `lastModified`. This is the wanted order.

The Dashboard builds Recent Activity from a numeric timestamp of `lastModified` and keeps the newest 12. The OpenSpec CLI writes the archive date with the local date of the machine that archives.

## Goals / Non-Goals

**Goals:**

- One comparison for archived changes, used by the server and the frontend.
- An archive date is handled as a calendar day and never goes through a time zone conversion.

**Non-Goals:**

- Finding the time of day of an archive (for example from Git). Standard OpenSpec data has only the day.
- Changing how `lastModified` is computed or how active changes and specs are sorted.
- A timeline view. That is a separate change, which builds on this order.

## Decisions

**One shared comparator in `src/shared/`.** `compareArchivedChanges(a, b)` orders by `archivedDate` descending with a missing date last, then `lastModified` descending, then name. `src/shared/delta-counts.ts` is already imported by both sides, so the location is proven. The parser, the spec History, and the Archive section all use it. Alternative: only change the two wrong sorts in place. Rejected, because three copies is how they drifted apart.

**Compare days as `YYYY-MM-DD` strings.** They sort correctly as text. `new Date('2026-12-14')` is midnight UTC, which shows as the previous day west of Greenwich and as a 09:00 time in Japan, so an archive date must not go through `formatDate` or `timestampValue`.

**Recent Activity sorts by day, then by timestamp.** Each item gets a day: `archivedDate`, or the local day of `lastModified`. The existing timestamp decides within a day. Alternative: turn the archive date into a timestamp at the end or start of the day. Rejected, because every archived change would then sort above or below everything else of that day.

**A missing archive date is not a feature.** The CLI always adds the date, so the specs do not describe the case. `archivedDate` can still be `null` in the types, so the code sorts such a folder last and shows its `lastModified`, as the spec History does today, instead of failing.

**Rename the one undated folder with `git mv`.** Its `created` date and its commit are both 2026-10-03.

**The change page header is included.** Otherwise the page would show a different date than the row that opened it.

## Risks / Trade-offs

- [A change archived today whose files were last edited earlier sorts below items modified today] → Accepted: it still appears on the right day, and within the day the order is the same as now.
- [After a clone, the order within one day still depends on file times] → Accepted: the day is right, and standard data has no time.
- [The time of day is no longer shown for archived changes] → The time shown was that of the last file edit, not of the archive, so it was misleading.
