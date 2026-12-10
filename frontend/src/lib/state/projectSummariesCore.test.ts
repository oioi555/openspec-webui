import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  indexProjectSummaries,
  normalizeProjectSummaries,
  normalizeProjectSummary,
  projectSummaryMessageAction,
} from './projectSummariesCore.ts';

const valid = {
  projectId: 'alpha',
  available: true,
  activeChanges: 2,
  taskProgress: { done: 4, total: 9, percentage: 44 },
  lastActivity: '2026-03-02T09:30:00.000Z',
};

test('normalizeProjectSummary keeps a well-formed entry and recomputes the percentage', () => {
  assert.deepEqual(normalizeProjectSummary({ ...valid, taskProgress: { done: 4, total: 9, percentage: 99 } }), valid);
});

test('normalizeProjectSummary rejects malformed entries', () => {
  assert.equal(normalizeProjectSummary(null), null);
  assert.equal(normalizeProjectSummary({ ...valid, projectId: '' }), null);
  assert.equal(normalizeProjectSummary({ ...valid, activeChanges: -1 }), null);
  assert.equal(normalizeProjectSummary({ ...valid, taskProgress: { done: 5, total: 2 } }), null);
  assert.equal(normalizeProjectSummary({ ...valid, taskProgress: null }), null);
});

test('normalizeProjectSummary defaults availability to true and activity to null', () => {
  const { available: _available, lastActivity: _lastActivity, ...rest } = valid;
  assert.deepEqual(normalizeProjectSummary(rest), { ...valid, lastActivity: null });
  assert.equal(normalizeProjectSummary({ ...valid, available: false })?.available, false);
});

test('normalizeProjectSummaries drops bad entries and tolerates non-arrays', () => {
  assert.deepEqual(normalizeProjectSummaries([valid, { nope: true }]), [valid]);
  assert.deepEqual(normalizeProjectSummaries({ summaries: [valid] }), []);
});

test('indexProjectSummaries keys summaries by project id', () => {
  const index = indexProjectSummaries([valid, { ...valid, projectId: 'beta' }]);
  assert.deepEqual([...index.keys()], ['alpha', 'beta']);
  assert.equal(index.get('beta')?.activeChanges, 2);
});

test('projectSummaryMessageAction replaces on a push, refetches on connect, and ignores the rest', () => {
  assert.deepEqual(projectSummaryMessageAction({ type: 'projects:summaries', summaries: [valid] }), {
    kind: 'replace',
    summaries: [valid],
  });
  assert.deepEqual(projectSummaryMessageAction({ type: 'connection:init', activeProjectId: null }), { kind: 'refetch' });
  assert.deepEqual(projectSummaryMessageAction({ type: 'data:refresh', entity: 'changes' }), { kind: 'ignore' });
  assert.deepEqual(projectSummaryMessageAction('garbage'), { kind: 'ignore' });
});
