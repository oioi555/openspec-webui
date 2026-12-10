import type { GitStatusResponse } from '../types/api';

export const GIT_POLL_INTERVAL_MS = 5_000;

export interface GitStatusControllerDeps {
  fetchStatus(projectId: string): Promise<GitStatusResponse>;
  isHidden(): boolean;
  onChange(status: GitStatusResponse | null): void;
  setTimer(callback: () => void, ms: number): unknown;
  clearTimer(timer: unknown): void;
}

/**
 * Loads one project's Git state, and keeps reloading it while anyone watches
 * and the page is visible. An answer for a project that is no longer the
 * current one is dropped.
 */
export function createGitStatusController(deps: GitStatusControllerDeps) {
  let projectId: string | null = null;
  let status: GitStatusResponse | null = null;
  let watchers = 0;
  let request = 0;
  let loading = false;
  let timer: unknown = null;

  function set(next: GitStatusResponse | null) {
    status = next;
    deps.onChange(next);
  }

  function cancelTimer() {
    if (timer !== null) {
      deps.clearTimer(timer);
      timer = null;
    }
  }

  function schedule() {
    cancelTimer();
    if (watchers > 0 && projectId !== null && !deps.isHidden()) {
      timer = deps.setTimer(() => {
        timer = null;
        void load();
      }, GIT_POLL_INTERVAL_MS);
    }
  }

  async function load(): Promise<void> {
    if (projectId === null || loading || deps.isHidden()) {
      return;
    }

    cancelTimer();
    const current = ++request;
    loading = true;
    let next: GitStatusResponse | null = null;
    try {
      next = await deps.fetchStatus(projectId);
    } catch {
      // Keep the last known state; only a missing one becomes unavailable.
      next = status ?? { kind: 'unavailable' };
    }

    if (current !== request) {
      return;
    }
    loading = false;
    set(next);
    // The next poll waits for this answer, so slow ones never pile up.
    schedule();
  }

  return {
    /** Load `next` unless it is already the current project. */
    sync(next: string | null) {
      if (next === projectId) {
        return;
      }
      projectId = next;
      request += 1;
      loading = false;
      cancelTimer();
      set(null);
      void load();
    },

    /** Keep the state current until the returned function is called. */
    watch(): () => void {
      watchers += 1;
      void load();
      return () => {
        watchers -= 1;
        if (watchers === 0) {
          cancelTimer();
        }
      };
    },

    /** Reload now if anyone is watching. */
    reload() {
      if (watchers > 0) {
        void load();
      }
    },

    /** The page became visible or hidden. */
    visibilityChanged() {
      if (deps.isHidden()) {
        cancelTimer();
      } else if (watchers > 0 || status === null) {
        void load();
      }
    },
  };
}

/** Absolute path of a file reported relative to the repository root. */
export function gitFilePath(root: string, path: string): string {
  return `${root.replace(/[\\/]+$/, '')}/${path}`;
}

/** The file name and its directory, shown separately so the name stays readable. */
export function splitGitPath(path: string): { name: string; directory: string } {
  const trimmed = path.replace(/\/$/, '');
  const slash = trimmed.lastIndexOf('/');
  return { name: path.slice(slash + 1), directory: slash < 0 ? '' : trimmed.slice(0, slash) };
}
