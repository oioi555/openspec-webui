import { stat } from 'fs/promises';
import type {
  Project,
  Spec,
  Change,
  Stats,
  ParseResult,
} from '../shared/types.js';
import { parseProject } from './project.js';
import { parseSpecs, parseSpec } from './specs.js';
import { parseChanges, parseChangeByName } from './changes.js';

export interface OpenSpecData {
  project: Project;
  specs: Spec[];
  changes: {
    active: Change[];
    archived: Change[];
  };
  stats: Stats;
}

/**
 * Parse an entire OpenSpec directory
 */
export async function parseOpenSpec(openspecPath: string): Promise<ParseResult<OpenSpecData>> {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate path exists
  try {
    const stats = await stat(openspecPath);
    if (!stats.isDirectory()) {
      return {
        data: null,
        errors: [`${openspecPath} is not a directory`],
        warnings: [],
      };
    }
  } catch (error) {
    return {
      data: null,
      errors: [`OpenSpec directory not found: ${openspecPath}`],
      warnings: [],
    };
  }

  // Parse all components
  const [projectResult, specsResult, changesResult] = await Promise.all([
    parseProject(openspecPath),
    parseSpecs(openspecPath),
    parseChanges(openspecPath),
  ]);

  errors.push(...projectResult.errors, ...specsResult.errors, ...changesResult.errors);
  warnings.push(...projectResult.warnings, ...specsResult.warnings, ...changesResult.warnings);

  if (!projectResult.data || !specsResult.data || !changesResult.data) {
    return { data: null, errors, warnings };
  }

  // Calculate stats
  const stats = calculateStats(specsResult.data, changesResult.data);

  return {
    data: {
      project: projectResult.data,
      specs: specsResult.data,
      changes: changesResult.data,
      stats,
    },
    errors,
    warnings,
  };
}

/**
 * Calculate overall statistics
 */
function calculateStats(
  specs: Spec[],
  changes: { active: Change[]; archived: Change[] }
): Stats {
  // Calculate overall task progress from active changes
  let totalDone = 0;
  let totalTasks = 0;

  for (const change of changes.active) {
    totalDone += change.taskProgress.done;
    totalTasks += change.taskProgress.total;
  }

  return {
    totalSpecs: specs.length,
    activeChanges: changes.active.length,
    archivedChanges: changes.archived.length,
    overallTaskProgress: {
      done: totalDone,
      total: totalTasks,
      percentage: totalTasks > 0 ? Math.round((totalDone / totalTasks) * 100) : 0,
    },
  };
}

// Re-export individual parsers for targeted updates
export { parseProject } from './project.js';
export { parseSpecs, parseSpec } from './specs.js';
export { parseChanges, parseChangeByName } from './changes.js';
export { parseTasks } from './tasks.js';
export { searchOpenSpec } from './search.js';
