import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { StoreCheckoutResult, StoreRecord } from './types/api';
import type { UnifiedProjectRow } from './storeHelpers';
import {
  createStoreCheckoutLoader,
  deriveDedicatedStoreLine,
  needsStoreCheckout,
  resolvePlanningStoreTarget,
} from './storeCheckoutCore';

const BOUND: StoreCheckoutResult = {
  kind: 'bound',
  storeId: 'team-plans',
  path: '/work/app/openspec/.local/team-plans',
  binding: '/work/app/openspec/.local/store-checkout.yaml',
};

function row(overrides: Partial<UnifiedProjectRow>): UnifiedProjectRow {
  return {
    canonicalRoot: '/somewhere',
    projectId: null,
    label: 'somewhere',
    path: '/somewhere',
    storeId: null,
    isStoreOnly: false,
    pointsToStoreId: null,
    referenceCount: 0,
    ...overrides,
  };
}

const STORES: StoreRecord[] = [{ id: 'team-plans', root: '/stores/team-plans' }];
const REGISTERED_ROW = row({ canonicalRoot: '/stores/team-plans', path: '/stores/team-plans', projectId: 'registered', storeId: 'team-plans' });

test('needsStoreCheckout asks the CLI only for dedicated and invalid declarations', () => {
  assert.equal(needsStoreCheckout('dedicated'), true);
  assert.equal(needsStoreCheckout('invalid'), true);
  assert.equal(needsStoreCheckout('shared'), false);
  assert.equal(needsStoreCheckout(null), false);
  assert.equal(needsStoreCheckout(undefined), false);
});

test('deriveDedicatedStoreLine leaves shared and absent pointers to the store list', () => {
  assert.equal(deriveDedicatedStoreLine('shared', BOUND), null);
  assert.equal(deriveDedicatedStoreLine(null, null), null);
});

test('deriveDedicatedStoreLine maps each CLI answer to a Store line state', () => {
  assert.deepEqual(deriveDedicatedStoreLine('dedicated', null), { kind: 'checking' });
  assert.deepEqual(deriveDedicatedStoreLine('dedicated', BOUND), { kind: 'bound', path: BOUND.kind === 'bound' ? BOUND.path : '' });
  assert.deepEqual(
    deriveDedicatedStoreLine('dedicated', { kind: 'error', code: 'store_checkout_unbound', message: 'Needs a checkout.' }),
    { kind: 'unbound', message: 'Needs a checkout.' },
  );
  assert.deepEqual(
    deriveDedicatedStoreLine('dedicated', { kind: 'error', code: 'store_checkout_binding_invalid', message: 'Gone.' }),
    { kind: 'broken', message: 'Gone.' },
  );
  assert.deepEqual(
    deriveDedicatedStoreLine('dedicated', { kind: 'error', code: 'store_checkout_project_mismatch', message: 'Nested.' }),
    { kind: 'error', message: 'Nested.' },
  );
  assert.deepEqual(
    deriveDedicatedStoreLine('invalid', { kind: 'error', code: 'invalid_store_pointer', message: 'Bad map.' }),
    { kind: 'error', message: 'Bad map.' },
  );
  assert.deepEqual(deriveDedicatedStoreLine('dedicated', { kind: 'unavailable' }), { kind: 'unavailable' });
  assert.deepEqual(deriveDedicatedStoreLine('invalid', BOUND), { kind: 'unavailable' });
});

test('resolvePlanningStoreTarget keeps the shared resolution through the registered checkout', () => {
  assert.deepEqual(
    resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'shared' }, null, [REGISTERED_ROW], STORES),
    { path: '/stores/team-plans', projectId: 'registered' },
  );
  assert.deepEqual(
    resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'shared' }, null, [], STORES),
    { path: '/stores/team-plans', projectId: null },
  );
  assert.equal(resolvePlanningStoreTarget({ id: 'unknown', checkout: 'shared' }, null, [], STORES), null);
});

test('resolvePlanningStoreTarget opens only the bound checkout of a dedicated project', () => {
  const bound = deriveDedicatedStoreLine('dedicated', BOUND);
  const boundRow = row({
    canonicalRoot: '/work/app/openspec/.local/team-plans',
    path: '/work/app/openspec/.local/team-plans',
    projectId: 'bound-project',
  });

  assert.deepEqual(
    resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'dedicated' }, bound, [REGISTERED_ROW, boundRow], STORES),
    { path: '/work/app/openspec/.local/team-plans', projectId: 'bound-project' },
  );
  assert.deepEqual(
    resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'dedicated' }, bound, [REGISTERED_ROW], STORES),
    { path: '/work/app/openspec/.local/team-plans', projectId: null },
  );
});

test('resolvePlanningStoreTarget never falls back to the registered checkout', () => {
  for (const line of [
    null,
    { kind: 'checking' } as const,
    { kind: 'unbound', message: 'x' } as const,
    { kind: 'broken', message: 'x' } as const,
    { kind: 'error', message: 'x' } as const,
    { kind: 'unavailable' } as const,
  ]) {
    assert.equal(resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'dedicated' }, line, [REGISTERED_ROW], STORES), null);
  }
  assert.equal(
    resolvePlanningStoreTarget({ id: 'team-plans', checkout: 'invalid' }, { kind: 'error', message: 'x' }, [REGISTERED_ROW], STORES),
    null,
  );
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test('createStoreCheckoutLoader drops an answer that arrives after a project switch', async () => {
  const answers: Array<StoreCheckoutResult | null> = [];
  const pending = [deferred<StoreCheckoutResult>(), deferred<StoreCheckoutResult>()];
  let call = 0;
  const loader = createStoreCheckoutLoader(() => pending[call++].promise, (answer) => answers.push(answer));

  const first = loader.load('project-a');
  const second = loader.load('project-b');
  pending[1].resolve({ kind: 'unavailable' });
  await second;
  pending[0].resolve(BOUND);
  await first;

  assert.deepEqual(answers, [null, null, { kind: 'unavailable' }]);
});

test('createStoreCheckoutLoader keeps the old answer while reloading the same project, and clears', async () => {
  const answers: Array<StoreCheckoutResult | null> = [];
  const loader = createStoreCheckoutLoader(() => Promise.resolve(BOUND), (answer) => answers.push(answer));

  await loader.load('project-a');
  await loader.load('project-a');
  loader.clear();

  assert.deepEqual(answers, [null, BOUND, BOUND, null]);
});

test('createStoreCheckoutLoader reports a failed request as unavailable', async () => {
  const answers: Array<StoreCheckoutResult | null> = [];
  const loader = createStoreCheckoutLoader(() => Promise.reject(new Error('offline')), (answer) => answers.push(answer));

  await loader.load('project-a');

  assert.deepEqual(answers, [null, { kind: 'unavailable' }]);
});
