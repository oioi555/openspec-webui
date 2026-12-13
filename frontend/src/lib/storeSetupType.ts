import type { PointerStoreCheckout, StoreDiscoveryStatus } from './types/api';

/**
 * A project's Store setup, named as the official Stores guide names it:
 * `store` (the project is a Store), `store-only` (a `store:` line sends its
 * planning to a Store), or `repo-local` (OpenSpec inside the repo, the
 * default). The guide's store-optional setup leaves no trace in a project, so
 * it is never returned.
 */
export type StoreSetupType = 'store' | 'store-only' | 'repo-local';

/**
 * The project's setup type, or null when it cannot be told: Store discovery is
 * how the app knows a Store root, so without discovery and without a `store:`
 * declaration a Store and a repo-local project look the same.
 */
export function storeSetupType(
  relationship: {
    isStoreRoot: boolean;
    pointerStoreId: string | null;
    pointerStoreCheckout: PointerStoreCheckout | null;
  } | null,
  discoveryStatus: StoreDiscoveryStatus,
): StoreSetupType | null {
  if (relationship?.isStoreRoot) return 'store';
  // Any declaration, an invalid one included: the config says so, and the
  // Store line reports the error.
  if (relationship && (relationship.pointerStoreId || relationship.pointerStoreCheckout)) return 'store-only';
  if (discoveryStatus === 'unavailable') return null;
  return 'repo-local';
}
