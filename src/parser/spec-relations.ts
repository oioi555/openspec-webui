import { countDeltaOperations } from '../shared/delta-counts.js';
import type { Change, SpecRelatedChange } from '../shared/types.js';

export { countDeltaOperations };

const ARCHIVE_PREFIX = /^\d{4}-\d{2}-\d{2}-/;

function compareDesc(a: string | null, b: string | null): number {
  return (b ?? '').localeCompare(a ?? '');
}

function toRelatedChange(change: Change, capability: string): SpecRelatedChange | null {
  const delta = change.specDeltas.find((candidate) => candidate.capability === capability);
  if (!delta) {
    return null;
  }

  return {
    name: change.name,
    displayName: change.isArchived ? change.name.replace(ARCHIVE_PREFIX, '') : change.name,
    isArchived: change.isArchived,
    archivedDate: change.archivedDate,
    lastModified: change.lastModified,
    counts: countDeltaOperations(delta.operations),
  };
}

/**
 * List the changes whose spec deltas target exactly `capability`:
 * active changes first (newest `lastModified` first), then archived changes
 * (newest archive date first, ties by `lastModified`).
 */
export function buildSpecRelatedChanges(
  capability: string,
  changes: { active: Change[]; archived: Change[] }
): SpecRelatedChange[] {
  const collect = (list: Change[]) =>
    list.map((change) => toRelatedChange(change, capability)).filter((entry): entry is SpecRelatedChange => entry !== null);

  const active = collect(changes.active).sort((a, b) => compareDesc(a.lastModified, b.lastModified));
  const archived = collect(changes.archived).sort(
    (a, b) => compareDesc(a.archivedDate, b.archivedDate) || compareDesc(a.lastModified, b.lastModified)
  );

  return [...active, ...archived];
}
