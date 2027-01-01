import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compareArchivedChanges, type ArchivedChangeOrderFields } from './archive-order.js';

function archived(name: string, lastModified: string | null): ArchivedChangeOrderFields {
  return { name, archivedDate: name.match(/^(\d{4}-\d{2}-\d{2})-/)?.[1] ?? null, lastModified };
}

function order(changes: ArchivedChangeOrderFields[]): string[] {
  return [...changes].sort(compareArchivedChanges).map((change) => change.name);
}

test('the archive date decides, even against the file times', () => {
  assert.deepEqual(
    order([
      archived('2026-12-09-add-a', '2027-01-01T00:00:00.000Z'),
      archived('2026-12-14-add-b', '2026-12-14T00:00:00.000Z'),
    ]),
    ['2026-12-14-add-b', '2026-12-09-add-a']
  );
});

test('changes archived on the same day are ordered by file time, newest first', () => {
  assert.deepEqual(
    order([
      archived('2026-12-14-add-a', '2026-12-14T01:00:00.000Z'),
      archived('2026-12-14-add-b', '2026-12-14T02:00:00.000Z'),
      archived('2026-12-14-add-c', null),
    ]),
    ['2026-12-14-add-b', '2026-12-14-add-a', '2026-12-14-add-c']
  );
});

test('equal days and file times fall back to the name', () => {
  const time = '2026-12-14T01:00:00.000Z';
  assert.deepEqual(
    order([archived('2026-12-14-b', time), archived('2026-12-14-a', time)]),
    ['2026-12-14-a', '2026-12-14-b']
  );
});

test('a folder without an archive date comes last', () => {
  assert.deepEqual(
    order([archived('update-b', '2027-01-01T00:00:00.000Z'), archived('2026-04-01-add-a', '2026-04-01T00:00:00.000Z')]),
    ['2026-04-01-add-a', 'update-b']
  );
});
