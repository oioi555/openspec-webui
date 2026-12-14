import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GitStatusResponse } from '../types/api.ts';
import { createGitStatusController, gitFilePath, splitGitPath } from './gitStatusCore.ts';

function repository(branch: string): GitStatusResponse {
  return {
    kind: 'repository',
    root: '/r',
    branch,
    head: 'abc',
    upstream: null,
    ahead: null,
    behind: null,
    commits: [],
    files: [],
    fileCount: 0,
    worktrees: [],
  };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

function setup() {
  const requests: Array<{ projectId: string; resolve(status: GitStatusResponse): void; reject(): void }> = [];
  const changes: Array<GitStatusResponse | null> = [];
  let timer: (() => void) | null = null;
  const page = { hidden: false };
  const controller = createGitStatusController({
    fetchStatus: (projectId) =>
      new Promise((resolve, reject) => requests.push({ projectId, resolve, reject: () => reject(new Error('x')) })),
    isHidden: () => page.hidden,
    onChange: (status) => changes.push(status),
    setTimer: (callback) => (timer = callback),
    clearTimer: () => {
      timer = null;
    },
  });
  return {
    controller,
    requests,
    changes,
    page,
    hasTimer: () => timer !== null,
    tick: () => {
      const callback = timer;
      timer = null;
      callback?.();
    },
  };
}

test('a switch clears the state and drops the previous project\'s answer', async () => {
  const { controller, requests, changes } = setup();
  controller.sync('a');
  controller.sync('b');
  assert.deepEqual(requests.map((request) => request.projectId), ['a', 'b']);

  requests[1]!.resolve(repository('b-branch'));
  await settle();
  requests[0]!.resolve(repository('a-branch'));
  await settle();

  assert.deepEqual(changes, [null, null, repository('b-branch')]);
});

test('without a watcher a project is loaded once', async () => {
  const { controller, requests, hasTimer } = setup();
  controller.sync('a');
  controller.sync('a');
  requests[0]!.resolve(repository('main'));
  await settle();

  controller.reload();
  assert.equal(requests.length, 1);
  assert.equal(hasTimer(), false);
});

test('a watcher polls after each answer and stops when it leaves', async () => {
  const { controller, requests, hasTimer, tick } = setup();
  controller.sync('a');
  const stop = controller.watch();
  assert.equal(requests.length, 1);
  assert.equal(hasTimer(), false);

  requests[0]!.resolve(repository('main'));
  await settle();
  tick();
  assert.equal(requests.length, 2);
  requests[1]!.resolve(repository('main'));
  await settle();
  assert.equal(hasTimer(), true);

  stop();
  assert.equal(hasTimer(), false);
});

test('a hidden page pauses polling and reloads when it returns', async () => {
  const { controller, requests, hasTimer, page } = setup();
  controller.sync('a');
  controller.watch();
  requests[0]!.resolve(repository('main'));
  await settle();

  page.hidden = true;
  controller.visibilityChanged();
  assert.equal(hasTimer(), false);
  controller.reload();
  assert.equal(requests.length, 1);

  page.hidden = false;
  controller.visibilityChanged();
  assert.equal(requests.length, 2);
});

test('a project opened on a hidden page loads once it is shown', () => {
  const { controller, requests, page } = setup();
  page.hidden = true;
  controller.sync('a');
  assert.equal(requests.length, 0);

  page.hidden = false;
  controller.visibilityChanged();
  assert.equal(requests.length, 1);
});

test('a failed request keeps the last state and polling goes on', async () => {
  const { controller, requests, changes, hasTimer, tick } = setup();
  controller.sync('a');
  controller.watch();
  requests[0]!.reject();
  await settle();
  assert.deepEqual(changes.at(-1), { kind: 'unavailable' });

  tick();
  requests[1]!.resolve(repository('main'));
  await settle();
  tick();
  requests[2]!.reject();
  await settle();
  assert.deepEqual(changes.at(-1), repository('main'));
  assert.equal(hasTimer(), true);
});

test('file paths join the repository root and split into name and directory', () => {
  assert.equal(gitFilePath('/r', 'a b/c.ts'), '/r/a b/c.ts');
  assert.deepEqual(splitGitPath('src/lib/a.ts'), { name: 'a.ts', directory: 'src/lib' });
  assert.deepEqual(splitGitPath('a.ts'), { name: 'a.ts', directory: '' });
  assert.deepEqual(splitGitPath('vendor/nested/'), { name: 'nested/', directory: 'vendor' });
});
