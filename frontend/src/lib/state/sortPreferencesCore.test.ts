import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createDefaultSortPreferences,
  parseSortPreferences,
  serializeSortPreferences,
} from './sortPreferencesCore';

test('defaults keep Name for Projects and Specs and Date elsewhere', () => {
  assert.deepEqual(createDefaultSortPreferences(), {
    projects: 'name',
    specs: 'name',
    explorerActiveChanges: 'date',
    explorerArchive: 'date',
    dashboardActiveChanges: 'date',
    dashboardRecentActivity: 'date',
    timelineSpecs: 'date',
    timelineChanges: 'date',
  });
});

test('stored choices round-trip and each control is kept separately', () => {
  const preferences = { ...createDefaultSortPreferences(), projects: 'date' as const, dashboardActiveChanges: 'name' as const };
  assert.deepEqual(parseSortPreferences(serializeSortPreferences(preferences)), preferences);
});

test('missing, malformed, or unknown values fall back to defaults', () => {
  const defaults = createDefaultSortPreferences();
  assert.deepEqual(parseSortPreferences(null), defaults);
  assert.deepEqual(parseSortPreferences('{not json'), defaults);
  assert.deepEqual(parseSortPreferences('[]'), defaults);
  assert.deepEqual(parseSortPreferences('"name"'), defaults);
  assert.deepEqual(parseSortPreferences('{"specs":"size","projects":"date","other":"name"}'), { ...defaults, projects: 'date' });
});

test('each sort control reads and writes its own remembered choice', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (path: string) => readFile(new URL(path, import.meta.url), 'utf8');
  const controls: Array<[string, string, string]> = [
    ['../components/shared/explorer-section/projects-explorer-section.svelte', 'sortMode', 'projects'],
    ['../components/shared/explorer-section/specs-tree-panel.svelte', 'sortMode', 'specs'],
    ['../components/layout/ExplorerPane.svelte', 'activeChangesSortMode', 'explorerActiveChanges'],
    ['../components/layout/ExplorerPane.svelte', 'archiveSortMode', 'explorerArchive'],
    ['../views/Dashboard.svelte', 'activeChangesSortMode', 'dashboardActiveChanges'],
    ['../views/Dashboard.svelte', 'recentActivitySortMode', 'dashboardRecentActivity'],
  ];
  for (const [path, variable, control] of controls) {
    const source = await read(path);
    assert.ok(source.includes(`let ${variable} = $derived(sortPreferencesStore.get('${control}'));`), `${path} reads ${control}`);
    assert.ok(source.includes(`onValueChange={(value) => sortPreferencesStore.set('${control}', value)}`), `${path} writes ${control}`);
  }
});
