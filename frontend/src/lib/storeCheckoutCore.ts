import type { PointerStoreCheckout, StoreCheckoutResult, StoreRecord } from './types/api';
import { normalizeCanonicalRoot, resolveStoreRoot, type UnifiedProjectRow } from './storeHelpers';

/**
 * Dedicated store checkouts (OpenSpec 2.4.0+). A dedicated project plans in
 * the checkout bound to its own directory, so only the CLI can say where that
 * is; a store map the CLI rejects is reported through the same call.
 */
export function needsStoreCheckout(checkout: PointerStoreCheckout | null | undefined): boolean {
  return checkout === 'dedicated' || checkout === 'invalid';
}

/** What the Dashboard Store line shows for a dedicated or invalid declaration. */
export type DedicatedStoreLine =
  | { kind: 'checking' }
  | { kind: 'bound'; path: string }
  | { kind: 'unbound'; message: string }
  | { kind: 'broken'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'unavailable' };

/**
 * The Store line state for a dedicated or invalid declaration, or null for a
 * shared pointer or no pointer, which keep resolving through the store list.
 */
export function deriveDedicatedStoreLine(
  checkout: PointerStoreCheckout | null | undefined,
  answer: StoreCheckoutResult | null,
): DedicatedStoreLine | null {
  if (!needsStoreCheckout(checkout)) {
    return null;
  }
  if (!answer) {
    return { kind: 'checking' };
  }
  if (answer.kind === 'unavailable') {
    return { kind: 'unavailable' };
  }
  if (answer.kind === 'bound') {
    // An invalid declaration never resolves through a binding.
    return checkout === 'dedicated' ? { kind: 'bound', path: answer.path } : { kind: 'unavailable' };
  }
  switch (answer.code) {
    case 'store_checkout_unbound':
      return { kind: 'unbound', message: answer.message };
    case 'store_checkout_binding_invalid':
      return { kind: 'broken', message: answer.message };
    default:
      return { kind: 'error', message: answer.message };
  }
}

/** Where `Open planning Store` goes: a path, and the project already registered there. */
export interface PlanningStoreTarget {
  path: string;
  projectId: string | null;
}

/**
 * The planning Store to open for a pointer project. A shared pointer opens the
 * registered checkout of its Store id. A dedicated pointer opens only its bound
 * checkout, matched by path; it never falls back to the registered checkout.
 */
export function resolvePlanningStoreTarget(
  pointer: { id: string | null; checkout: PointerStoreCheckout | null },
  dedicatedLine: DedicatedStoreLine | null,
  rows: UnifiedProjectRow[],
  stores: StoreRecord[],
): PlanningStoreTarget | null {
  if (pointer.checkout === 'dedicated' || pointer.checkout === 'invalid') {
    if (pointer.checkout !== 'dedicated' || dedicatedLine?.kind !== 'bound') {
      return null;
    }
    const path = normalizeCanonicalRoot(dedicatedLine.path);
    const row = rows.find((candidate) => candidate.projectId && candidate.canonicalRoot === path);
    return { path, projectId: row?.projectId ?? null };
  }

  if (!pointer.id) {
    return null;
  }
  const path = resolveStoreRoot(pointer.id, [], stores);
  if (!path) {
    return null;
  }
  const row = rows.find((candidate) => candidate.storeId === pointer.id);
  return { path, projectId: row?.projectId ?? null };
}

/**
 * Loads the store-checkout answer for the active project. An answer for a
 * project that is no longer the one asked about last is dropped.
 */
export function createStoreCheckoutLoader(
  fetchAnswer: () => Promise<StoreCheckoutResult>,
  apply: (answer: StoreCheckoutResult | null) => void,
) {
  let request = 0;
  let currentKey: string | null = null;

  return {
    /** Ask again for `key` (the project id); clears the answer when the key changes. */
    load(key: string): Promise<void> {
      const ticket = ++request;
      if (currentKey !== key) {
        currentKey = key;
        apply(null);
      }
      return fetchAnswer()
        .catch((): StoreCheckoutResult => ({ kind: 'unavailable' }))
        .then((answer) => {
          if (ticket === request) apply(answer);
        });
    },
    /** Forget the answer, for a project that needs none. */
    clear(): void {
      request++;
      currentKey = null;
      apply(null);
    },
  };
}
