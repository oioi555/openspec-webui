import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildProjectPanelRows, projectActivityLabel, sortProjectPanelRows } from './projectsPanelCore.ts';
import type { UnifiedProjectRow } from './storeHelpers.ts';
import type { ProjectProgressSummary } from './types/api.ts';

function row(overrides: Partial<UnifiedProjectRow> & { label: string; path: string }): UnifiedProjectRow {
  return {
    canonicalRoot: overrides.path,
    projectId: null,
    storeId: null,
    isStoreOnly: false,
    pointsToStoreId: null,
    referenceCount: 0,
    ...overrides,
  };
}

function summary(projectId: string, overrides: Partial<ProjectProgressSummary> = {}): ProjectProgressSummary {
  return {
    projectId,
    available: true,
    activeChanges: 2,
    taskProgress: { done: 12, total: 20, percentage: 60 },
    lastActivity: null,
    ...overrides,
  };
}

const rows = [
  row({ projectId: 'b', label: 'beta', path: '/p/beta' }),
  row({ projectId: 'a', label: 'alpha', path: '/p/alpha' }),
  row({ projectId: 'c', label: 'charlie', path: '/p/charlie' }),
  row({ projectId: 'd', label: 'delta', path: '/p/delta' }),
  row({ label: 'store-repo', path: '/p/store-repo', storeId: 'team', isStoreOnly: true }),
];

const summaries = new Map([
  ['a', summary('a', { lastActivity: '2026-03-01T10:00:00.000Z' })],
  ['b', summary('b', { activeChanges: 0, taskProgress: { done: 0, total: 0, percentage: 0 }, lastActivity: null })],
  ['c', summary('c', { available: false, activeChanges: 0, taskProgress: { done: 0, total: 0, percentage: 0 } })],
]);

const versionStatus = [
  { path: '/p/alpha', status: 'update-available' as const, skillsScope: 'project' as const },
  { path: '/p/beta', status: 'up-to-date' as const, skillsScope: 'shared' as const },
  { path: '/p/charlie', status: 'unknown' as const },
];

function build(activeProjectId: string | null = 'a') {
  return buildProjectPanelRows({ rows, summaries, versionStatus, activeProjectId });
}

test('rows carry progress from the summaries', () => {
  const byKey = new Map(build().map((entry) => [entry.key, entry]));

  assert.deepEqual(byKey.get('a')?.progress, { kind: 'active', activeChanges: 2, done: 12, total: 20, percentage: 60 });
  assert.deepEqual(byKey.get('b')?.progress, { kind: 'idle' });
  assert.deepEqual(byKey.get('c')?.progress, { kind: 'unavailable' });
  assert.deepEqual(byKey.get('d')?.progress, { kind: 'pending' });
  assert.deepEqual(byKey.get('/p/store-repo')?.progress, { kind: 'store-only' });
});

test('only the active registered project is marked active', () => {
  const marked = build('a').filter((entry) => entry.isActive).map((entry) => entry.key);
  assert.deepEqual(marked, ['a']);
});

test('the update mark follows update-available only', () => {
  const flagged = build().filter((entry) => entry.needsUpdate).map((entry) => entry.key);
  assert.deepEqual(flagged, ['a']);
});

test('rows say whether their skills are shared or their own', () => {
  const byKey = new Map(build().map((entry) => [entry.key, entry.skillsScope]));
  assert.equal(byKey.get('a'), 'project');
  assert.equal(byKey.get('b'), 'shared');
  assert.equal(byKey.get('c'), null);
  assert.equal(byKey.get('/p/store-repo'), null);
});

test('Store-only rows cannot be removed and registered rows can', () => {
  const byKey = new Map(build().map((entry) => [entry.key, entry]));
  assert.equal(byKey.get('/p/store-repo')?.removable, false);
  assert.equal(byKey.get('a')?.removable, true);
});

test('name sorting orders by label', () => {
  assert.deepEqual(
    sortProjectPanelRows(build(), 'name').map((entry) => entry.label),
    ['alpha', 'beta', 'charlie', 'delta', 'store-repo'],
  );
});

test('date sorting puts recent activity first and the rest in name order', () => {
  const withActivity = buildProjectPanelRows({
    rows,
    summaries: new Map([
      ...summaries,
      ['d', summary('d', { lastActivity: '2026-03-05T08:00:00.000Z' })],
    ]),
    versionStatus,
    activeProjectId: 'a',
  });

  assert.deepEqual(
    sortProjectPanelRows(withActivity, 'date').map((entry) => entry.label),
    ['delta', 'alpha', 'beta', 'charlie', 'store-repo'],
  );
});

test('activity labels keep archive dates date-only', () => {
  assert.equal(projectActivityLabel('2026-03-05'), '2026-03-05');
  assert.match(projectActivityLabel('2026-03-05T08:00:00.000Z'), /^2026-03-0\d \d{2}:\d{2}$/);
  assert.equal(projectActivityLabel(null), '');
});

test('switching the active project does not reorder rows', () => {
  for (const mode of ['name', 'date'] as const) {
    assert.deepEqual(
      sortProjectPanelRows(build('a'), mode).map((entry) => entry.key),
      sortProjectPanelRows(build('d'), mode).map((entry) => entry.key),
    );
  }
});
