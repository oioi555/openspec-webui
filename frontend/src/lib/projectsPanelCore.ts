import { formatDate } from './utils';
import type { UnifiedProjectRow } from './storeHelpers';
import type { ExplorerSortMode } from './components/shared/explorer-section/sort-utils';
import type { ProjectProgressSummary, ProjectVersionStatusEntry } from './types/api';

/** What a Projects row shows below its name. */
export type ProjectRowProgress =
  /** A registered Store that is not a WebUI project: no progress is tracked. */
  | { kind: 'store-only' }
  /** A registered project whose first summary has not arrived yet. */
  | { kind: 'pending' }
  | { kind: 'unavailable' }
  /** Readable, but without active changes. */
  | { kind: 'idle' }
  | { kind: 'active'; activeChanges: number; done: number; total: number; percentage: number };

export interface ProjectPanelRow {
  /** Stable key: the project id, or the canonical root for Store-only rows. */
  key: string;
  projectId: string | null;
  label: string;
  path: string;
  canonicalRoot: string;
  storeId: string | null;
  isStoreOnly: boolean;
  pointsToStoreId: string | null;
  referenceCount: number;
  isActive: boolean;
  progress: ProjectRowProgress;
  /** `openspec update` would change this project's files. */
  needsUpdate: boolean;
  /** Shared or own OpenSpec skills; null when none or not known yet. */
  skillsScope: 'project' | 'shared' | null;
  lastActivity: string | null;
  /** Only registered WebUI projects can be removed from the list. */
  removable: boolean;
}

export interface ProjectPanelInputs {
  rows: readonly UnifiedProjectRow[];
  summaries: ReadonlyMap<string, ProjectProgressSummary>;
  versionStatus: readonly Pick<ProjectVersionStatusEntry, 'path' | 'status' | 'skillsScope'>[];
  activeProjectId: string | null;
}

function rowProgress(row: UnifiedProjectRow, summary: ProjectProgressSummary | undefined): ProjectRowProgress {
  if (row.isStoreOnly || row.projectId === null) {
    return { kind: 'store-only' };
  }
  if (!summary) {
    return { kind: 'pending' };
  }
  if (!summary.available) {
    return { kind: 'unavailable' };
  }
  if (summary.activeChanges === 0) {
    return { kind: 'idle' };
  }
  return {
    kind: 'active',
    activeChanges: summary.activeChanges,
    done: summary.taskProgress.done,
    total: summary.taskProgress.total,
    percentage: summary.taskProgress.percentage,
  };
}

export function buildProjectPanelRows({ rows, summaries, versionStatus, activeProjectId }: ProjectPanelInputs): ProjectPanelRow[] {
  const updateNeeded = new Set(
    versionStatus.filter((entry) => entry.status === 'update-available').map((entry) => entry.path),
  );

  const scopes = new Map(versionStatus.map((entry) => [entry.path, entry.skillsScope]));

  return rows.map((row) => {
    const summary = row.projectId ? summaries.get(row.projectId) : undefined;
    const registered = row.projectId !== null && !row.isStoreOnly;
    return {
      key: row.projectId ?? row.canonicalRoot,
      projectId: row.projectId,
      label: row.label,
      path: row.path,
      canonicalRoot: row.canonicalRoot,
      storeId: row.storeId,
      isStoreOnly: row.isStoreOnly,
      pointsToStoreId: row.pointsToStoreId,
      referenceCount: row.referenceCount,
      isActive: registered && row.projectId === activeProjectId,
      progress: rowProgress(row, summary),
      needsUpdate: registered && (updateNeeded.has(row.path) || updateNeeded.has(row.canonicalRoot)),
      skillsScope: registered ? (scopes.get(row.path) ?? scopes.get(row.canonicalRoot) ?? null) : null,
      lastActivity: summary?.available ? summary.lastActivity : null,
      removable: registered,
    };
  });
}

/** Archive dates are date-only and stay so; formatting them would invent a time. */
export function projectActivityLabel(lastActivity: string | null): string {
  return lastActivity && /^\d{4}-\d{2}-\d{2}$/.test(lastActivity) ? lastActivity : formatDate(lastActivity);
}

function activityTime(row: ProjectPanelRow): number {
  if (!row.lastActivity) {
    return Number.NaN;
  }
  return Date.parse(row.lastActivity);
}

function compareByName(left: ProjectPanelRow, right: ProjectPanelRow): number {
  return left.label.localeCompare(right.label) || left.path.localeCompare(right.path);
}

/**
 * `name` orders by label; `date` puts the most recent change activity (edited
 * or archived) first and the rows without activity after them, in name order. Neither mode
 * looks at when a project was last opened, so switching never reorders rows.
 */
export function sortProjectPanelRows(rows: readonly ProjectPanelRow[], mode: ExplorerSortMode): ProjectPanelRow[] {
  const sorted = [...rows];
  if (mode === 'name') {
    return sorted.sort(compareByName);
  }

  return sorted.sort((left, right) => {
    const leftTime = activityTime(left);
    const rightTime = activityTime(right);
    const leftHas = !Number.isNaN(leftTime);
    const rightHas = !Number.isNaN(rightTime);
    if (leftHas && rightHas && leftTime !== rightTime) {
      return rightTime - leftTime;
    }
    if (leftHas !== rightHas) {
      return leftHas ? -1 : 1;
    }
    return compareByName(left, right);
  });
}
