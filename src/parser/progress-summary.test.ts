import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdir, mkdtemp, rm, utimes, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { summarizeProjectProgress } from './progress-summary.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createOpenSpecRoot() {
  const root = await mkdtemp(join(tmpdir(), 'openspec-webui-progress-'));
  tempDirs.push(root);
  return root;
}

async function writeChange(openspecPath: string, relativePath: string, tasks: string, mtimeIso?: string) {
  const changePath = join(openspecPath, 'changes', relativePath);
  await mkdir(changePath, { recursive: true });
  const tasksPath = join(changePath, 'tasks.md');
  await writeFile(tasksPath, tasks);
  if (mtimeIso) {
    const date = new Date(mtimeIso);
    await utimes(tasksPath, date, date);
  }
}

test('summarizeProjectProgress totals tasks across active changes only', async () => {
  const root = await createOpenSpecRoot();
  await writeChange(root, 'first-change', '- [x] a\n- [x] b\n- [x] c\n- [ ] d\n- [ ] e\n');
  await writeChange(root, 'second-change', '- [x] a\n- [ ] b\n- [ ] c\n- [ ] d\n');
  await writeChange(root, 'archive/2026-01-01-old-change', '- [x] a\n- [x] b\n');

  const progress = await summarizeProjectProgress(root);

  assert.deepEqual(progress, {
    available: true,
    activeChanges: 2,
    taskProgress: { done: 4, total: 9, percentage: 44 },
    lastActivity: progress.lastActivity,
  });
});

test('summarizeProjectProgress prefers active-change activity newer than the last archive', async () => {
  const root = await createOpenSpecRoot();
  await writeChange(root, 'older-change', '- [ ] a\n', '2026-03-01T08:00:00.000Z');
  await writeChange(root, 'newer-change', '- [ ] a\n', '2026-03-02T09:30:00.000Z');
  await writeChange(root, 'archive/2026-02-20-archived', '- [x] a\n', '2026-03-05T00:00:00.000Z');

  const progress = await summarizeProjectProgress(root);

  assert.equal(progress.lastActivity, '2026-03-02T09:30:00.000Z');
});

test('summarizeProjectProgress reports the newest archive date from the directory names', async () => {
  const root = await createOpenSpecRoot();
  await writeChange(root, 'stale-change', '- [ ] a\n', '2026-01-10T08:00:00.000Z');
  await writeChange(root, 'archive/2026-03-05-newest', '- [x] a\n', '2026-01-01T00:00:00.000Z');
  await writeChange(root, 'archive/2026-02-01-older', '- [x] a\n', '2026-06-01T00:00:00.000Z');
  await writeChange(root, 'archive/no-date', '- [x] a\n');

  assert.equal((await summarizeProjectProgress(root)).lastActivity, '2026-03-05');
});

test('summarizeProjectProgress treats a project without changes as available and empty', async () => {
  const root = await createOpenSpecRoot();

  const progress = await summarizeProjectProgress(root);

  assert.deepEqual(progress, {
    available: true,
    activeChanges: 0,
    taskProgress: { done: 0, total: 0, percentage: 0 },
    lastActivity: null,
  });
});

test('summarizeProjectProgress reports an unreadable directory as unavailable', async () => {
  const root = await createOpenSpecRoot();

  const progress = await summarizeProjectProgress(join(root, 'missing', 'openspec'));

  assert.deepEqual(progress, {
    available: false,
    activeChanges: 0,
    taskProgress: { done: 0, total: 0, percentage: 0 },
    lastActivity: null,
  });
});
