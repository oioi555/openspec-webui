import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { compareArchivedBySortMode } from './sort-utils';

const changes = [
  { name: '2026-12-09-search', archivedDate: '2026-12-09', lastModified: '2027-01-01T00:00:00.000Z' },
  { name: '2026-12-14-zoom', archivedDate: '2026-12-14', lastModified: '2026-12-14T00:00:00.000Z' },
  { name: '2026-04-01-theme', archivedDate: '2026-04-01', lastModified: '2027-01-01T00:00:00.000Z' },
];

test('Date order of the archive follows the archive date', () => {
  assert.deepEqual(
    [...changes].sort(compareArchivedBySortMode('date')).map((change) => change.name),
    ['2026-12-14-zoom', '2026-12-09-search', '2026-04-01-theme'],
  );
});

test('Name order of the archive ignores the date prefix', () => {
  assert.deepEqual(
    [...changes].sort(compareArchivedBySortMode('name')).map((change) => change.name),
    ['2026-12-09-search', '2026-04-01-theme', '2026-12-14-zoom'],
  );
});

test('the Archive section sorts and dates its rows with the shared helpers', async () => {
  const source = await readFile(new URL('./archive-explorer-section.svelte', import.meta.url), 'utf8');
  assert.match(source, /\[\.\.\.changes\]\.sort\(compareArchivedBySortMode\(sortMode\)\)/);
  assert.match(source, /date=\{formatChangeDate\(change\) \|\| null\}/);
  assert.doesNotMatch(source, /lastModified/);
});
