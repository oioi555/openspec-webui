import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLifecycleActionsLoader } from './lifecycleActionsCore';
import type { LifecycleActionsResult } from './types/api';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const EMPTY: LifecycleActionsResult = { status: 'ok', configPath: '/p/openspec/config.yaml', line: 1, hooks: [] };
const OTHER: LifecycleActionsResult = { status: 'unavailable' };

test('applies the answer of a request', async () => {
  const applied: Array<LifecycleActionsResult | null> = [];
  const loader = createLifecycleActionsLoader(async () => EMPTY, (result) => applied.push(result));
  await loader.load();
  assert.deepEqual(applied, [EMPTY]);
});

test('a newer request wins over an older one that answers later', async () => {
  const first = deferred<LifecycleActionsResult>();
  const second = deferred<LifecycleActionsResult>();
  const queue = [first, second];
  const applied: Array<LifecycleActionsResult | null> = [];
  const loader = createLifecycleActionsLoader(() => queue.shift()!.promise, (result) => applied.push(result));
  const a = loader.load();
  const b = loader.load();
  second.resolve(OTHER);
  await b;
  first.resolve(EMPTY);
  await a;
  assert.deepEqual(applied, [OTHER]);
});

test('a failed request reads as unavailable', async () => {
  const applied: Array<LifecycleActionsResult | null> = [];
  const loader = createLifecycleActionsLoader(async () => {
    throw new Error('network');
  }, (result) => applied.push(result));
  await loader.load();
  assert.deepEqual(applied, [{ status: 'unavailable' }]);
});

test('clear forgets the answer and drops a request in flight', async () => {
  const pending = deferred<LifecycleActionsResult>();
  const applied: Array<LifecycleActionsResult | null> = [];
  const loader = createLifecycleActionsLoader(() => pending.promise, (result) => applied.push(result));
  const load = loader.load();
  loader.clear();
  pending.resolve(EMPTY);
  await load;
  assert.deepEqual(applied, [null]);
});
