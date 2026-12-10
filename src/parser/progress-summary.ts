import { readdir, stat } from 'fs/promises';
import { join } from 'path';

import type { ProjectProgress } from '../shared/types.js';
import { parseChanges } from './changes.js';

export function unavailableProjectProgress(): ProjectProgress {
  return {
    available: false,
    activeChanges: 0,
    taskProgress: { done: 0, total: 0, percentage: 0 },
    lastActivity: null,
  };
}

/**
 * Newest archive date (`YYYY-MM-DD`), read from the archive directory names.
 * Their mtimes are not used because a fresh clone resets them.
 */
async function newestArchiveDate(openspecPath: string): Promise<string | null> {
  let newest: string | null = null;
  try {
    const entries = await readdir(join(openspecPath, 'changes', 'archive'), { withFileTypes: true });
    for (const entry of entries) {
      const date = entry.isDirectory() ? entry.name.match(/^(\d{4}-\d{2}-\d{2})-/)?.[1] : undefined;
      if (date && !Number.isNaN(Date.parse(date)) && (newest === null || date > newest)) {
        newest = date;
      }
    }
  } catch {
    // The archive is optional.
  }
  return newest;
}

/**
 * Summarize a project's active changes without parsing archived changes or
 * main specs. Uses the change parser so task counts and activity times match
 * what the rest of the UI shows for the same project.
 */
export async function summarizeProjectProgress(openspecPath: string): Promise<ProjectProgress> {
  try {
    const info = await stat(openspecPath);
    if (!info.isDirectory()) {
      return unavailableProjectProgress();
    }
  } catch {
    return unavailableProjectProgress();
  }

  const result = await parseChanges(openspecPath, { includeArchived: false });
  if (!result.data) {
    return unavailableProjectProgress();
  }

  let done = 0;
  let total = 0;
  let lastActivity = await newestArchiveDate(openspecPath);
  let newest = lastActivity ? Date.parse(lastActivity) : Number.NEGATIVE_INFINITY;

  for (const change of result.data.active) {
    done += change.taskProgress.done;
    total += change.taskProgress.total;

    const timestamp = change.lastModified ? Date.parse(change.lastModified) : Number.NaN;
    if (!Number.isNaN(timestamp) && timestamp > newest) {
      newest = timestamp;
      lastActivity = change.lastModified;
    }
  }

  return {
    available: true,
    activeChanges: result.data.active.length,
    taskProgress: {
      done,
      total,
      percentage: total > 0 ? Math.round((done / total) * 100) : 0,
    },
    lastActivity,
  };
}
