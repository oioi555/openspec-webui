import type { ProjectProgressSummary } from '$lib/types/api';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nonNegativeInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

/** One summary entry from untrusted JSON, or null when it is malformed. */
export function normalizeProjectSummary(value: unknown): ProjectProgressSummary | null {
  if (!isRecord(value) || typeof value.projectId !== 'string' || !value.projectId) {
    return null;
  }

  const progress = isRecord(value.taskProgress) ? value.taskProgress : null;
  const activeChanges = nonNegativeInteger(value.activeChanges);
  const done = nonNegativeInteger(progress?.done);
  const total = nonNegativeInteger(progress?.total);
  if (activeChanges === null || done === null || total === null || done > total) {
    return null;
  }

  return {
    projectId: value.projectId,
    available: value.available !== false,
    activeChanges,
    taskProgress: {
      done,
      total,
      percentage: total > 0 ? Math.round((done / total) * 100) : 0,
    },
    lastActivity: typeof value.lastActivity === 'string' ? value.lastActivity : null,
  };
}

export function normalizeProjectSummaries(value: unknown): ProjectProgressSummary[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const summaries: ProjectProgressSummary[] = [];
  for (const entry of value) {
    const summary = normalizeProjectSummary(entry);
    if (summary) {
      summaries.push(summary);
    }
  }
  return summaries;
}

export function indexProjectSummaries(summaries: readonly ProjectProgressSummary[]): Map<string, ProjectProgressSummary> {
  return new Map(summaries.map((summary) => [summary.projectId, summary]));
}

export type ProjectSummaryMessageAction =
  | { kind: 'replace'; summaries: ProjectProgressSummary[] }
  | { kind: 'refetch' }
  | { kind: 'ignore' };

/**
 * What a WebSocket message means for the summary list: a push replaces it, and
 * `connection:init` (every connect and reconnect) refetches it so pushes missed
 * while disconnected are not lost.
 */
export function projectSummaryMessageAction(message: unknown): ProjectSummaryMessageAction {
  if (!isRecord(message)) {
    return { kind: 'ignore' };
  }
  if (message.type === 'projects:summaries') {
    return { kind: 'replace', summaries: normalizeProjectSummaries(message.summaries) };
  }
  if (message.type === 'connection:init') {
    return { kind: 'refetch' };
  }
  return { kind: 'ignore' };
}
