import assert from 'node:assert/strict';
import { test } from 'node:test';

import { entriesFromHeadings, pickCurrentEntry } from './outlineCore';

test('pickCurrentEntry returns the first entry at the top of the document', () => {
  assert.equal(pickCurrentEntry([
    { id: 'a', top: 40 },
    { id: 'b', top: 400 },
  ]), 'a');
});

test('pickCurrentEntry returns the last heading scrolled past the top', () => {
  assert.equal(pickCurrentEntry([
    { id: 'a', top: -500 },
    { id: 'b', top: -20 },
    { id: 'c', top: 300 },
  ]), 'b');
  assert.equal(pickCurrentEntry([
    { id: 'a', top: -500 },
    { id: 'b', top: 24 },
  ]), 'b');
});

test('pickCurrentEntry skips entries without an element and handles empty lists', () => {
  assert.equal(pickCurrentEntry([
    { id: 'missing', top: null },
    { id: 'b', top: 100 },
  ]), 'b');
  assert.equal(pickCurrentEntry([]), null);
});

test('entriesFromHeadings normalizes levels and drops headings without ids or text', () => {
  assert.deepEqual(entriesFromHeadings([
    { id: 'md-purpose', text: 'Purpose', depth: 2 },
    { id: 'md-req', text: ' Requirement: A ', depth: 3 },
    { id: '', text: 'No id', depth: 2 },
    { id: 'md-empty', text: '  ', depth: 3 },
  ]), [
    { id: 'md-purpose', label: 'Purpose', level: 1 },
    { id: 'md-req', label: 'Requirement: A', level: 2 },
  ]);
  assert.deepEqual(entriesFromHeadings([]), []);
});

test('selectOutline ignores content published by another tab', async () => {
  const { selectOutline } = await import('./outlineCore');
  const contents = { 'spec:a': { entries: [{ id: 'x', label: 'X', level: 1 }] } };
  assert.deepEqual(selectOutline(contents, 'spec:a').entries.map((entry) => entry.id), ['x']);
  assert.deepEqual(selectOutline(contents, 'spec:b').entries, []);
});

test('projectListEntries orders by last opened and marks the active project', async () => {
  const { projectListEntries } = await import('./outlineCore');
  const project = (id: string, lastOpenedAt: number) => ({
    id, label: id, path: `/repo/${id}`, addedAt: 0, lastOpenedAt, pointerStoreId: null, referenceStoreIds: [],
  });
  const entries = projectListEntries([project('old', 1), project('new', 3), project('mid', 2)], 'mid');
  assert.deepEqual(entries.map((entry) => [entry.id, entry.isActive]), [['new', false], ['mid', true], ['old', false]]);
  assert.deepEqual(projectListEntries([], null), []);
});
