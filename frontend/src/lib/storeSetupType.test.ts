import assert from 'node:assert/strict';
import { test } from 'node:test';

import { storeSetupType } from './storeSetupType';

const none = { isStoreRoot: false, pointerStoreId: null, pointerStoreCheckout: null };

test('a Store root is a Store, before anything else', () => {
  assert.equal(storeSetupType({ ...none, isStoreRoot: true }, 'stores'), 'store');
  assert.equal(storeSetupType({ isStoreRoot: true, pointerStoreId: 'team', pointerStoreCheckout: 'shared' }, 'stores'), 'store');
});

test('any store: declaration is store-only, an invalid one included, even without discovery', () => {
  assert.equal(storeSetupType({ ...none, pointerStoreId: 'team', pointerStoreCheckout: 'shared' }, 'stores'), 'store-only');
  assert.equal(storeSetupType({ ...none, pointerStoreId: 'team', pointerStoreCheckout: 'dedicated' }, 'unavailable'), 'store-only');
  assert.equal(storeSetupType({ ...none, pointerStoreCheckout: 'invalid' }, 'empty'), 'store-only');
});

test('otherwise repo-local, unless discovery is unavailable', () => {
  assert.equal(storeSetupType(none, 'stores'), 'repo-local');
  assert.equal(storeSetupType(none, 'empty'), 'repo-local');
  // No relationship at all (resolveActiveStoreRelationship returns null).
  assert.equal(storeSetupType(null, 'empty'), 'repo-local');
  assert.equal(storeSetupType(none, 'unavailable'), null);
  assert.equal(storeSetupType(null, 'unavailable'), null);
});
