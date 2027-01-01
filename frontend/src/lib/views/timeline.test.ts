import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { render } from 'svelte/server';

import type { ChangeSummary, SpecSummary } from '$lib/types/api';

// Compiles Svelte components and rune modules for the node test runner (see settingsTab.test.ts).
await register(new URL('../components/layout/settings-ssr-loader.mjs', import.meta.url));

const { activeChanges, archivedChanges, specs } = await import('../state/appData.svelte.ts');
const { projectStore } = await import('../state/projects.svelte.ts');
const { sortPreferencesStore } = await import('../state/sortPreferences.svelte.ts');
const { tabStore, TIMELINE_TAB_ID } = await import('../state/tabs.svelte.ts');
const { default: Timeline } = await import('./Timeline.svelte');

function change(name: string, options: { created?: string; specs?: string[] } = {}): ChangeSummary {
  const archivedDate = name.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
  return {
    name,
    path: `/tmp/${name}`,
    isArchived: archivedDate !== null,
    createdDate: options.created ?? null,
    archivedDate,
    lastModified: null,
    taskProgress: { done: 0, total: 0, percentage: 0 },
    specDeltaCount: options.specs?.length ?? 0,
    specNames: options.specs ?? [],
    hasProposal: true,
    hasDesign: false,
    fileCount: 1,
    groupCount: 1,
    otherFileCount: 0,
  };
}

function spec(name: string): SpecSummary {
  return { name, path: `/tmp/${name}`, lastModified: null };
}

beforeEach(() => {
  projectStore.setActiveProjectId('demo');
  sortPreferencesStore.set('timelineSpecs', 'date');
  sortPreferencesStore.set('timelineChanges', 'date');
  tabStore.openTimeline();
  tabStore.clearViewerState(TIMELINE_TAB_ID);
  specs.value = [spec('git-status'), spec('search')];
  activeChanges.value = [change('add-timeline', { created: '2026-12-30' })];
  archivedChanges.value = [
    change('2026-12-29-keep-browser', { created: '2026-12-29', specs: ['git-status'] }),
    change('2026-12-10-add-git', { created: '2026-12-09', specs: ['git-status'] }),
    change('2026-04-01-add-search', { specs: ['search'] }),
  ];
});

const body = () => render(Timeline, { props: {} }).body;
/** The names of the rows, top to bottom. */
const rowNames = (html: string) =>
  [...html.matchAll(/data-testid="timeline-(?:spec|change)-row".*?<button[^>]*? title="([^"]+)"/gs)].map((match) => match[1]);
const showChanges = () =>
  tabStore.setViewerState(TIMELINE_TAB_ID, { projectId: 'demo', mode: 'changes', scales: { specs: 'month', changes: 'day' }, scroll: {} });

test('Specs mode lists the specs as they appeared and groups the changes of a month in one marker', () => {
  const html = body();
  assert.deepEqual(rowNames(html), ['search', 'git-status']);
  assert.match(html, /data-timeline-marker="2026-04"/);
  assert.match(html, /aria-label="search, 2026-04-01: add-search"/);
  assert.match(html, /aria-label="git-status, 2026-12: 2 changes"[^>]*data-timeline-marker="2026-12"/);
});

test('Changes mode lists active changes first and names both dates of a bar', () => {
  showChanges();
  const html = body();
  assert.deepEqual(rowNames(html), [
    'add-timeline',
    '2026-12-29-keep-browser',
    '2026-12-10-add-git',
    '2026-04-01-add-search',
  ]);
  assert.match(html, /aria-label="add-git, 2026-12-09 → 2026-12-10"/);
  assert.match(html, /aria-label="add-search, 2026-04-01"/);
  assert.match(html, /aria-label="add-timeline, 2026-12-30 → Today"/);
});

test('each mode follows its own remembered Date / Name choice', () => {
  sortPreferencesStore.set('timelineSpecs', 'name');
  assert.deepEqual(rowNames(body()), ['git-status', 'search']);
  assert.match(body(), /title="Name"[^>]*aria-label="Specs Sort by"|aria-label="Specs Sort by"[^>]*title="Name"/);
  showChanges();
  assert.equal(rowNames(body())[1], '2026-12-29-keep-browser');
});

test('a project without changes, or no project, shows an empty state and no axis', () => {
  activeChanges.value = [];
  archivedChanges.value = [];
  assert.match(body(), /data-testid="timeline-empty"/);
  assert.doesNotMatch(body(), /data-testid="timeline-scroll"/);
  projectStore.setActiveProjectId(null);
  assert.match(body(), /No project is active/);
});

test('the view supplies the outline, can be dragged, and opens changes at the delta of the spec', async () => {
  const source = await readFile(new URL('./Timeline.svelte', import.meta.url), 'utf8');
  assert.match(source, /outlineStore\.publish\(TIMELINE_TAB_ID, \{\s*entries: groups\.map/);
  assert.match(source, /container \? outlineStore\.attachScrollRoot\(container\) : undefined/);
  assert.match(source, /attachDragScroll\(element, /);
  assert.equal(source.match(/openChangeAtDelta\((?:marker\.changes\[0\]|change)\.name, row\.spec\)/g)?.length, 2);
  assert.match(source, /<ExplorerSortControl/);
});
