import type { LifecycleActionsResult } from './types/api';

/**
 * Loads the project's lifecycle actions (`openspec lifecycle actions --json`
 * through the server). The Dashboard summary and Project Setup each load them
 * whenever the project data refreshes. A newer request always wins over an
 * older one, and a failed request reads as unavailable, which hides the
 * Lifecycle Actions section instead of reporting an error.
 */
export function createLifecycleActionsLoader(
  fetchActions: () => Promise<LifecycleActionsResult>,
  apply: (result: LifecycleActionsResult | null) => void,
) {
  return createLatestAnswerLoader<LifecycleActionsResult>(fetchActions, apply, { status: 'unavailable' });
}

/**
 * Loads one answer about the active project. A newer request always wins over
 * an older one, and a failed request applies `failed`.
 */
export function createLatestAnswerLoader<T>(
  fetchAnswer: () => Promise<T>,
  apply: (result: T | null) => void,
  failed: T,
) {
  let request = 0;

  return {
    /** Ask again; the previous answer stays until this one arrives. */
    load(): Promise<void> {
      const ticket = ++request;
      return fetchAnswer()
        .catch((): T => failed)
        .then((result) => {
          if (ticket === request) apply(result);
        });
    },
    /** Forget the answer, for no project. Any answer still in flight is dropped. */
    clear(): void {
      request++;
      apply(null);
    },
  };
}
