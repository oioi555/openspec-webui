import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Change, DeltaOperation } from '../shared/types.js';
import { buildSpecRelatedChanges, countDeltaOperations } from './spec-relations.js';

function op(type: DeltaOperation['type'], name = 'Req'): DeltaOperation {
  return { type, name, content: '', startLine: 1, endLine: 1 };
}

function change(
  name: string,
  options: { archived?: boolean; lastModified?: string; deltas?: Record<string, DeltaOperation[]> } = {}
): Change {
  const archivedDate = options.archived ? name.slice(0, 10) : null;
  return {
    name,
    path: `/tmp/${name}`,
    isArchived: options.archived ?? false,
    createdDate: null,
    archivedDate,
    proposal: null,
    tasks: [],
    tasksRaw: null,
    taskProgress: { total: 0, done: 0, percentage: 0 },
    design: null,
    specDeltas: Object.entries(options.deltas ?? {}).map(([capability, operations]) => ({
      capability,
      content: '',
      operations,
    })),
    lastModified: options.lastModified ?? null,
    files: [],
    fileGroups: [],
    otherFiles: [],
    otherFileCount: 0,
  };
}

test('countDeltaOperations omits zero counts', () => {
  assert.deepEqual(countDeltaOperations([op('added'), op('added'), op('modified')]), { added: 2, modified: 1 });
  assert.deepEqual(countDeltaOperations([]), {});
});

test('buildSpecRelatedChanges lists active changes first, then archived newest first', () => {
  const result = buildSpecRelatedChanges('explorer-pane', {
    active: [
      change('older-active', { lastModified: '2026-01-01T00:00:00.000Z', deltas: { 'explorer-pane': [op('added')] } }),
      change('newer-active', { lastModified: '2026-02-01T00:00:00.000Z', deltas: { 'explorer-pane': [op('modified')] } }),
      change('unrelated', { deltas: { search: [op('added')] } }),
    ],
    archived: [
      change('2025-05-01-old', { archived: true, deltas: { 'explorer-pane': [op('removed')] } }),
      change('2025-06-01-tie-a', { archived: true, lastModified: '2025-06-01T01:00:00.000Z', deltas: { 'explorer-pane': [op('added')] } }),
      change('2025-06-01-tie-b', { archived: true, lastModified: '2025-06-01T02:00:00.000Z', deltas: { 'explorer-pane': [op('added')] } }),
    ],
  });

  assert.deepEqual(
    result.map((entry) => entry.name),
    ['newer-active', 'older-active', '2025-06-01-tie-b', '2025-06-01-tie-a', '2025-05-01-old']
  );
  assert.equal(result[2].displayName, 'tie-b');
  assert.equal(result[2].archivedDate, '2025-06-01');
  assert.equal(result[0].displayName, 'newer-active');
  assert.deepEqual(result[4].counts, { removed: 1 });
});

test('buildSpecRelatedChanges matches nested capability paths exactly', () => {
  const result = buildSpecRelatedChanges('user-auth', {
    active: [change('nested', { deltas: { 'identity/user-auth': [op('added')] } })],
    archived: [],
  });
  assert.deepEqual(result, []);

  const nested = buildSpecRelatedChanges('identity/user-auth', {
    active: [change('nested', { deltas: { 'identity/user-auth': [op('added'), op('renamed')] } })],
    archived: [],
  });
  assert.deepEqual(nested.map((entry) => entry.counts), [{ added: 1, renamed: 1 }]);
});
