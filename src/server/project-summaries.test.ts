import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import type { ProjectProgress, ProjectProgressSummary } from '../shared/types.js';
import { createProjectSummaryService, createSummaryWatcher, isIgnoredSummaryPath } from './project-summaries.js';

function progress(activeChanges: number, done: number, total: number, lastActivity: string | null = null): ProjectProgress {
  return {
    available: true,
    activeChanges,
    taskProgress: { done, total, percentage: total > 0 ? Math.round((done / total) * 100) : 0 },
    lastActivity,
  };
}

function createHarness(initialProjects: Array<{ id: string; path: string }>) {
  let projects = [...initialProjects];
  const results = new Map<string, ProjectProgress>();
  const summarizeCalls: string[] = [];
  const watchers: Array<{ openspecPath: string; onEvent: () => void; closed: boolean }> = [];
  const timers = new Map<number, () => void>();
  let nextTimer = 1;
  const updates: ProjectProgressSummary[][] = [];

  const service = createProjectSummaryService({
    listProjects: () => projects,
    summarize: async (openspecPath) => {
      summarizeCalls.push(openspecPath);
      return results.get(openspecPath) ?? progress(0, 0, 0);
    },
    createWatcher: (openspecPath, onEvent) => {
      const watcher = { openspecPath, onEvent, closed: false };
      watchers.push(watcher);
      return { close: () => { watcher.closed = true; } };
    },
    onUpdate: (summaries) => updates.push(summaries),
    setTimer: (callback) => {
      const id = nextTimer++;
      timers.set(id, callback);
      return id;
    },
    clearTimer: (handle) => timers.delete(handle as number),
    logger: { warn: () => {} },
  });

  return {
    service,
    results,
    summarizeCalls,
    watchers,
    timers,
    updates,
    setProjects(next: Array<{ id: string; path: string }>) {
      projects = next;
    },
    async runTimers() {
      const pending = [...timers.values()];
      timers.clear();
      for (const callback of pending) callback();
      await service.idle();
    },
  };
}

const openspecOf = (root: string) => join(root, 'openspec');

test('start-up summarizes every registered project and getSummaries waits for it', async () => {
  const harness = createHarness([
    { id: 'a', path: '/projects/a' },
    { id: 'b', path: '/projects/b' },
  ]);
  harness.results.set(openspecOf('/projects/a'), progress(2, 4, 9));
  harness.results.set(openspecOf('/projects/b'), progress(1, 0, 3));

  const summaries = await harness.service.getSummaries();

  assert.deepEqual(summaries, [
    { projectId: 'a', ...progress(2, 4, 9) },
    { projectId: 'b', ...progress(1, 0, 3) },
  ]);
  assert.deepEqual(harness.watchers.map((watcher) => watcher.openspecPath), [openspecOf('/projects/a'), openspecOf('/projects/b')]);
  assert.equal(harness.updates.length, 0, 'start-up does not broadcast');
});

test('watcher events are coalesced into one refresh that broadcasts the change', async () => {
  const harness = createHarness([{ id: 'a', path: '/projects/a' }]);
  harness.results.set(openspecOf('/projects/a'), progress(1, 1, 4));
  await harness.service.ready();
  harness.summarizeCalls.length = 0;

  harness.results.set(openspecOf('/projects/a'), progress(1, 2, 4));
  harness.watchers[0].onEvent();
  harness.watchers[0].onEvent();
  assert.equal(harness.timers.size, 1, 'the second event replaces the pending timer');

  await harness.runTimers();

  assert.equal(harness.summarizeCalls.length, 1);
  assert.deepEqual(harness.updates, [[{ projectId: 'a', ...progress(1, 2, 4) }]]);
});

test('an unchanged summary is not broadcast', async () => {
  const harness = createHarness([{ id: 'a', path: '/projects/a' }]);
  harness.results.set(openspecOf('/projects/a'), progress(1, 1, 4));
  await harness.service.ready();

  harness.watchers[0].onEvent();
  await harness.runTimers();

  assert.equal(harness.updates.length, 0);
});

test('syncProjects starts new projects and drops removed ones', async () => {
  const harness = createHarness([
    { id: 'a', path: '/projects/a' },
    { id: 'b', path: '/projects/b' },
  ]);
  await harness.service.ready();

  harness.results.set(openspecOf('/projects/c'), progress(3, 1, 2));
  harness.setProjects([
    { id: 'a', path: '/projects/a' },
    { id: 'c', path: '/projects/c' },
  ]);
  await harness.service.syncProjects();

  assert.equal(harness.watchers.find((watcher) => watcher.openspecPath === openspecOf('/projects/b'))?.closed, true);
  assert.equal(harness.watchers.find((watcher) => watcher.openspecPath === openspecOf('/projects/c'))?.closed, false);
  assert.deepEqual(harness.updates.at(-1)?.map((summary) => summary.projectId), ['a', 'c']);
  assert.deepEqual((await harness.service.getSummaries()).find((summary) => summary.projectId === 'c'), {
    projectId: 'c',
    ...progress(3, 1, 2),
  });
});

test('syncProjects without registry changes does not broadcast', async () => {
  const harness = createHarness([{ id: 'a', path: '/projects/a' }]);
  await harness.service.ready();

  await harness.service.syncProjects();

  assert.equal(harness.updates.length, 0);
});

test('a refresh for a project removed meanwhile is dropped', async () => {
  const harness = createHarness([{ id: 'a', path: '/projects/a' }]);
  await harness.service.ready();

  harness.results.set(openspecOf('/projects/a'), progress(5, 5, 5));
  harness.watchers[0].onEvent();
  harness.setProjects([]);
  await harness.service.syncProjects();
  await harness.runTimers();

  assert.deepEqual(harness.updates, [[]]);
  assert.deepEqual(await harness.service.getSummaries(), []);
});

test('close stops watchers and later events do nothing', async () => {
  const harness = createHarness([{ id: 'a', path: '/projects/a' }]);
  await harness.service.ready();
  harness.watchers[0].onEvent();

  await harness.service.close();

  assert.equal(harness.watchers[0].closed, true);
  assert.equal(harness.timers.size, 0, 'pending timers are cleared');
  harness.watchers[0].onEvent();
  await harness.runTimers();
  assert.equal(harness.updates.length, 0);
});

test('a watcher that is ready only after the service closed is closed too', async () => {
  let started = () => {};
  const creating = new Promise<void>((resolve) => { started = resolve; });
  let finish = () => {};
  const slowFolder = new Promise<void>((resolve) => { finish = resolve; });
  let watcherClosed = false;
  const service = createProjectSummaryService({
    listProjects: () => [{ id: 'a', path: '/projects/a' }],
    summarize: async () => progress(0, 0, 0),
    createWatcher: async () => {
      started();
      await slowFolder;
      return { close: () => { watcherClosed = true; } };
    },
  });

  await creating;
  await service.close();
  finish();
  await service.idle();

  assert.equal(watcherClosed, true);
});

test('only an existing openspec folder is watched', async () => {
  const root = await mkdtemp(join(tmpdir(), 'project-summaries-'));
  try {
    assert.equal(await createSummaryWatcher(openspecOf(root), () => {}), null);
    await mkdir(openspecOf(root));
    const watcher = await createSummaryWatcher(openspecOf(root), () => {});
    assert.ok(watcher);
    await watcher.close();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('a failing summarize reports the project as unavailable', async () => {
  const service = createProjectSummaryService({
    listProjects: () => [{ id: 'a', path: '/projects/a' }],
    summarize: async () => {
      throw new Error('boom');
    },
    createWatcher: () => null,
    logger: { warn: () => {} },
  });

  const summaries = await service.getSummaries();

  assert.equal(summaries[0].available, false);
  assert.equal(summaries[0].activeChanges, 0);
  await service.close();
});

test('the summary watcher only follows active changes', () => {
  const root = join('/projects', 'a', 'openspec');

  assert.equal(isIgnoredSummaryPath(root, root), false);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes')), false);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'add-thing')), false);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'add-thing', 'tasks.md')), false);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'add-thing', 'specs', 'cap', 'spec.md')), false);

  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'archive')), true);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'archive', '2026-01-01-old', 'tasks.md')), true);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'specs', 'cap', 'spec.md')), true);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'config.yaml')), true);
  assert.equal(isIgnoredSummaryPath(root, join(root, 'changes', 'add-thing', '.openspec.yaml')), true);
  assert.equal(isIgnoredSummaryPath(root, join('/projects', 'a', 'README.md')), true);
});
