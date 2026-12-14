import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

import type { GitWorktree } from '../shared/types.js';
import { readStoreCheckoutBinding, readWorktreeBindings } from './worktree-store-checkout.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function makeDir(): Promise<string> {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'openspec-webui-binding-')));
  tempDirs.push(dir);
  return dir;
}

async function bind(projectDir: string, binding: Record<string, unknown> | string) {
  await mkdir(join(projectDir, 'openspec', '.local'), { recursive: true });
  const content = typeof binding === 'string'
    ? binding
    : Object.entries(binding).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n') + '\n';
  await writeFile(join(projectDir, 'openspec', '.local', 'store-checkout.yaml'), content);
}

function worktree(path: string, extra: Partial<GitWorktree> = {}): GitWorktree {
  return { path, branch: 'main', head: 'abc1234', current: false, locked: false, prunable: false, ...extra };
}

test('a binding naming the Store, this folder, and an existing checkout is bound', async () => {
  const project = await makeDir();
  const checkout = await makeDir();
  await bind(project, { version: 1, store: 'team', path: checkout, project });
  assert.deepEqual(await readStoreCheckoutBinding(project, 'team'), { state: 'bound', path: checkout });
});

test('no binding file is unbound', async () => {
  const project = await makeDir();
  assert.deepEqual(await readStoreCheckoutBinding(project, 'team'), { state: 'unbound' });
});

test('a binding the CLI would reject is invalid, with the reason', async () => {
  const checkout = await makeDir();

  const otherStore = await makeDir();
  await bind(otherStore, { version: 1, store: 'other', path: checkout, project: otherStore });
  assert.deepEqual(await readStoreCheckoutBinding(otherStore, 'team'), { state: 'invalid', reason: 'other-store' });

  const copied = await makeDir();
  await bind(copied, { version: 1, store: 'team', path: checkout, project: '/somewhere/else' });
  assert.deepEqual(await readStoreCheckoutBinding(copied, 'team'), { state: 'invalid', reason: 'other-folder' });

  const missing = await makeDir();
  await bind(missing, { version: 1, store: 'team', path: join(checkout, 'gone'), project: missing });
  assert.deepEqual(await readStoreCheckoutBinding(missing, 'team'), { state: 'invalid', reason: 'missing-checkout' });

  const partial = await makeDir();
  await bind(partial, { version: 1, store: 'team' });
  assert.deepEqual(await readStoreCheckoutBinding(partial, 'team'), { state: 'invalid', reason: 'unreadable' });

  const broken = await makeDir();
  await bind(broken, 'store: [unclosed\n');
  assert.deepEqual(await readStoreCheckoutBinding(broken, 'team'), { state: 'invalid', reason: 'unreadable' });
});

test('readWorktreeBindings looks at the project folder inside each worktree and skips prunable ones', async () => {
  const main = await makeDir();
  const feature = await makeDir();
  const checkout = await makeDir();
  // The project sits in a subfolder of the repository.
  const mainProject = join(main, 'apps', 'web');
  const featureProject = join(feature, 'apps', 'web');
  await mkdir(mainProject, { recursive: true });
  await mkdir(featureProject, { recursive: true });
  await bind(mainProject, { version: 1, store: 'team', path: checkout, project: mainProject });

  const result = await readWorktreeBindings(
    [worktree(main, { current: true }), worktree(feature, { branch: 'feature' }), worktree('/gone', { prunable: true })],
    { repoRoot: main, projectRoot: mainProject, storeId: 'team' },
  );

  assert.deepEqual(result.map((entry) => entry.storeCheckout), [
    { state: 'bound', path: checkout },
    { state: 'unbound' },
    undefined,
  ]);
  assert.equal('storeCheckout' in result[2]!, false);
});
