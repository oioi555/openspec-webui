import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { createFileWatcher, type FileChangeEvent } from './file-watcher.js';

const EVENT_TIMEOUT_MS = 5_000;
/** Longer than the watcher's write-settle delay, so a late event would show up. */
const QUIET_PERIOD_MS = 400;

type SeenEvent = Pick<FileChangeEvent, 'affectedEntity' | 'entityId'>;

async function startWatcher(t: TestContext, projectFolder = 'project') {
  const root = await mkdtemp(join(tmpdir(), 'openspec-webui-watcher-'));
  const openspecPath = join(root, projectFolder, 'openspec');
  await mkdir(join(openspecPath, 'specs', 'auth'), { recursive: true });
  await mkdir(join(openspecPath, 'changes', 'add-login', 'research'), { recursive: true });
  await mkdir(join(openspecPath, 'changes', 'archive', '2026-01-01-old'), { recursive: true });

  const seen = new Map<string, SeenEvent>();
  const watcher = createFileWatcher(openspecPath, (event) => {
    seen.set(relative(openspecPath, event.path).split(sep).join('/'), {
      affectedEntity: event.affectedEntity,
      entityId: event.entityId,
    });
  });
  t.after(async () => {
    await watcher.close();
    await rm(root, { recursive: true, force: true });
  });
  await new Promise<void>((resolve) => watcher.once('ready', () => resolve()));

  return {
    seen,
    async write(path: string) {
      const target = join(openspecPath, ...path.split('/'));
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, 'content\n');
    },
    async waitFor(path: string): Promise<SeenEvent> {
      const deadline = Date.now() + EVENT_TIMEOUT_MS;
      while (!seen.has(path)) {
        assert.ok(Date.now() < deadline, `no event for ${path}; saw: ${[...seen.keys()].join(', ') || 'nothing'}`);
        await delay(20);
      }
      return seen.get(path)!;
    },
  };
}

test('file watcher reports specs, changes and config files', async (t) => {
  const watcher = await startWatcher(t);
  await watcher.write('specs/auth/spec.md');
  await watcher.write('changes/add-login/tasks.md');
  await watcher.write('config.yaml');

  assert.deepEqual(await watcher.waitFor('specs/auth/spec.md'), { affectedEntity: 'specs', entityId: 'auth' });
  assert.deepEqual(await watcher.waitFor('changes/add-login/tasks.md'), { affectedEntity: 'changes', entityId: 'add-login' });
  assert.deepEqual(await watcher.waitFor('config.yaml'), { affectedEntity: 'project', entityId: undefined });
});

for (const folder of [join('.claude', 'worktrees', 'task'), join('node_modules', 'project')]) {
  test(`file watcher reports changes in a project below ${folder.split(sep).join('/')}`, async (t) => {
    const watcher = await startWatcher(t, folder);
    await watcher.write('specs/auth/spec.md');

    assert.deepEqual(await watcher.waitFor('specs/auth/spec.md'), { affectedEntity: 'specs', entityId: 'auth' });
  });
}

test('file watcher reports config.yml as a project change', async (t) => {
  const watcher = await startWatcher(t);
  await watcher.write('config.yml');

  assert.deepEqual(await watcher.waitFor('config.yml'), { affectedEntity: 'project', entityId: undefined });
});

test('file watcher reports every Other File of active and archived changes', async (t) => {
  const watcher = await startWatcher(t);
  const active = ['notes.json', 'data.yaml', 'memo.txt', 'LICENSE', '.openspec.yaml'].map((name) => `changes/add-login/${name}`);
  const archived = 'changes/archive/2026-01-01-old/notes.json';
  for (const path of [...active, archived]) await watcher.write(path);

  for (const path of active) {
    assert.deepEqual(await watcher.waitFor(path), { affectedEntity: 'changes', entityId: 'add-login' });
  }
  assert.deepEqual(await watcher.waitFor(archived), { affectedEntity: 'changes', entityId: '2026-01-01-old' });
});

test('file watcher ignores files the app does not show', async (t) => {
  const watcher = await startWatcher(t);
  const ignored = [
    '.openspec.yaml',
    'notes.json',
    'specs/auth/data.json',
    'specs/auth/.spec.md.swp',
    'changes/notes.json',
    'changes/archive/notes.json',
    'changes/add-login/.tasks.md.swp',
    'changes/add-login/.cache/tasks.md',
    'changes/add-login/.cache/.openspec.yaml',
    'changes/add-login/research/data.json',
    'changes/add-login/research/config.yaml',
    'changes/add-login/node_modules/readme.md',
  ];
  for (const path of ignored) await watcher.write(path);
  await watcher.write('changes/add-login/tasks.md');
  await watcher.waitFor('changes/add-login/tasks.md');
  await delay(QUIET_PERIOD_MS);

  assert.deepEqual(ignored.filter((path) => watcher.seen.has(path)), []);
});
