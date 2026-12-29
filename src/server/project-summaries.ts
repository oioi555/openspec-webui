import { access } from 'fs/promises';
import { relative, sep } from 'path';
import chokidar from 'chokidar';

import { summarizeProjectProgress, unavailableProjectProgress } from '../parser/progress-summary.js';
import type { ProjectProgress, ProjectProgressSummary } from '../shared/types.js';
import { getOpenSpecPath, type ProjectEntry } from './project-registry.js';

/** Settle delay that coalesces bursts such as `openspec archive` moving a change. */
export const SUMMARY_SETTLE_MS = 300;
const INITIAL_SUMMARY_CONCURRENCY = 3;
/** Upper bound for waiting on a watcher's initial scan before a sync resolves. */
const WATCHER_READY_TIMEOUT_MS = 2_000;

export interface ClosableSummaryWatcher {
  close(): Promise<void> | void;
  /** Resolves when the watcher's initial scan is done and later edits are seen. */
  ready?: Promise<void>;
}

export interface ProjectSummaryDependencies {
  listProjects: () => readonly Pick<ProjectEntry, 'id' | 'path'>[];
  summarize: (openspecPath: string) => Promise<ProjectProgress>;
  /** Watch a project's active changes; null when the directory cannot be watched. */
  createWatcher: (
    openspecPath: string,
    onEvent: () => void,
  ) => ClosableSummaryWatcher | null | Promise<ClosableSummaryWatcher | null>;
  /** Receives the full summary list whenever it changes after start-up. */
  onUpdate: (summaries: ProjectProgressSummary[]) => void;
  settleMs: number;
  setTimer: (callback: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
  logger: Pick<Console, 'warn'>;
}

export interface ProjectSummaryService {
  /** Resolves once the start-up summaries are computed. */
  ready(): Promise<void>;
  /** Every registered project's summary, waiting for start-up first. */
  getSummaries(): Promise<ProjectProgressSummary[]>;
  /** Start or stop summarizing projects to match the registry, then broadcast. */
  syncProjects(): Promise<void>;
  /** Resolves when no summary computation is in flight (tests and shutdown). */
  idle(): Promise<void>;
  close(): Promise<void>;
}

interface SummaryEntry {
  path: string;
  openspecPath: string;
  watcher: ClosableSummaryWatcher | null;
  timer: unknown;
  sequence: number;
  summary: ProjectProgressSummary;
}

/**
 * True for paths the summary watcher skips: anything outside `changes/`,
 * the archive, and dot-entries. Only active changes affect a summary.
 */
export function isIgnoredSummaryPath(openspecPath: string, path: string): boolean {
  const relativePath = relative(openspecPath, path);
  if (relativePath === '') {
    return false;
  }
  if (relativePath.startsWith('..')) {
    return true;
  }

  const parts = relativePath.split(sep);
  if (parts.some((part) => part.startsWith('.'))) {
    return true;
  }
  if (parts[0] !== 'changes') {
    return true;
  }
  return parts[1] === 'archive';
}

export async function createSummaryWatcher(
  openspecPath: string,
  onEvent: () => void,
): Promise<ClosableSummaryWatcher | null> {
  try {
    await access(openspecPath);
  } catch {
    return null;
  }

  const watcher = chokidar.watch(openspecPath, {
    ignored: (path: string) => isIgnoredSummaryPath(openspecPath, path),
    ignoreInitial: true,
    persistent: true,
    awaitWriteFinish: {
      stabilityThreshold: 100,
      pollInterval: 50,
    },
  });

  const ready = new Promise<void>((resolve) => {
    watcher.once('ready', () => resolve());
  });

  watcher.on('all', () => onEvent());
  watcher.on('error', (error) => {
    // Without a listener an `error` event would throw and crash the server.
    console.warn(`[project-summaries] error watching ${openspecPath}:`, error);
  });

  return {
    ready,
    close: () => watcher.close(),
  };
}

async function waitForWatcher(watcher: ClosableSummaryWatcher | null) {
  if (!watcher?.ready) {
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    watcher.ready,
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, WATCHER_READY_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
}

function sameSummary(left: ProjectProgressSummary, right: ProjectProgressSummary): boolean {
  return left.available === right.available &&
    left.activeChanges === right.activeChanges &&
    left.taskProgress.done === right.taskProgress.done &&
    left.taskProgress.total === right.taskProgress.total &&
    left.lastActivity === right.lastActivity;
}

async function runWithConcurrency<T>(items: readonly T[], limit: number, task: (item: T) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await task(item);
    }
  });
  await Promise.all(workers);
}

export function createProjectSummaryService(
  options: Partial<ProjectSummaryDependencies> & Pick<ProjectSummaryDependencies, 'listProjects'>
): ProjectSummaryService {
  const deps: ProjectSummaryDependencies = {
    summarize: summarizeProjectProgress,
    createWatcher: createSummaryWatcher,
    onUpdate: () => {},
    settleMs: SUMMARY_SETTLE_MS,
    setTimer: (callback, ms) => setTimeout(callback, ms),
    clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    logger: console,
    ...options,
  };

  const entries = new Map<string, SummaryEntry>();
  const inFlight = new Set<Promise<void>>();
  let closed = false;

  function track(promise: Promise<void>) {
    inFlight.add(promise);
    void promise.finally(() => inFlight.delete(promise));
  }

  function summaryList(): ProjectProgressSummary[] {
    return [...entries.values()].map((entry) => entry.summary);
  }

  function emit() {
    if (!closed) {
      deps.onUpdate(summaryList());
    }
  }

  async function summarize(projectId: string, openspecPath: string): Promise<ProjectProgressSummary> {
    try {
      return { projectId, ...(await deps.summarize(openspecPath)) };
    } catch (error) {
      deps.logger.warn(`[project-summaries] failed to summarize ${openspecPath}:`, error);
      return { projectId, ...unavailableProjectProgress() };
    }
  }

  async function refreshProject(projectId: string) {
    const entry = entries.get(projectId);
    if (!entry || closed) {
      return;
    }

    entry.sequence += 1;
    const sequence = entry.sequence;
    const next = await summarize(projectId, entry.openspecPath);

    // Dropped when the project was removed or a newer refresh started meanwhile.
    if (closed || entries.get(projectId) !== entry || entry.sequence !== sequence) {
      return;
    }

    if (!sameSummary(entry.summary, next)) {
      entry.summary = next;
      emit();
    }
  }

  function scheduleRefresh(projectId: string) {
    const entry = entries.get(projectId);
    if (!entry || closed) {
      return;
    }

    if (entry.timer !== null) {
      deps.clearTimer(entry.timer);
    }
    entry.timer = deps.setTimer(() => {
      entry.timer = null;
      track(refreshProject(projectId));
    }, deps.settleMs);
  }

  async function releaseEntry(entry: SummaryEntry) {
    if (entry.timer !== null) {
      deps.clearTimer(entry.timer);
      entry.timer = null;
    }
    try {
      await entry.watcher?.close();
    } catch (error) {
      deps.logger.warn('[project-summaries] failed to close watcher:', error);
    }
  }

  async function reconcile(): Promise<boolean> {
    const projects = deps.listProjects();
    const wanted = new Map(projects.map((project) => [project.id, project.path]));
    let changed = false;

    for (const [projectId, entry] of [...entries]) {
      if (wanted.get(projectId) !== entry.path) {
        entries.delete(projectId);
        await releaseEntry(entry);
        changed = true;
      }
    }

    const added = projects.filter((project) => !entries.has(project.id));
    for (const project of added) {
      const openspecPath = getOpenSpecPath(project.path);
      entries.set(project.id, {
        path: project.path,
        openspecPath,
        watcher: null,
        timer: null,
        sequence: 0,
        summary: { projectId: project.id, ...unavailableProjectProgress() },
      });
    }

    await runWithConcurrency(added, INITIAL_SUMMARY_CONCURRENCY, async (project) => {
      const entry = entries.get(project.id);
      if (!entry || closed) {
        return;
      }
      entry.summary = await summarize(project.id, entry.openspecPath);
      if (closed || entries.get(project.id) !== entry) {
        return;
      }
      const watcher = await deps.createWatcher(entry.openspecPath, () => scheduleRefresh(project.id));
      if (closed || entries.get(project.id) !== entry) {
        // Closed while the folder was being checked, so nothing else would stop this watcher.
        await watcher?.close();
        return;
      }
      entry.watcher = watcher;
      // Resolve the sync only once edits made right after it will be seen.
      await waitForWatcher(entry.watcher);
    });

    return changed || added.length > 0;
  }

  let queue: Promise<unknown> = Promise.resolve();
  function serialized<T>(work: () => Promise<T>): Promise<T> {
    const run = queue.then(work, work);
    queue = run.catch(() => {});
    return run;
  }

  const readyPromise = serialized(async () => {
    await reconcile();
  });

  return {
    ready: () => readyPromise,

    async getSummaries() {
      await readyPromise;
      return summaryList();
    },

    syncProjects() {
      return serialized(async () => {
        if (closed) {
          return;
        }
        if (await reconcile()) {
          emit();
        }
      });
    },

    async idle() {
      await queue;
      while (inFlight.size > 0) {
        await Promise.all([...inFlight]);
      }
    },

    async close() {
      closed = true;
      const current = [...entries.values()];
      entries.clear();
      await Promise.all(current.map((entry) => releaseEntry(entry)));
    },
  };
}
