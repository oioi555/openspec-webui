import type { CommandAvailability, ProjectVersionStatusResponse } from './types/api';
import { PROJECT_UPDATE_COMMAND, buildProjectForceUpdateCommand, buildProjectUpdateCommand } from './state/projectVersionStatusCore';

/** Matches the IconBox and validation summary variants. */
export type ProjectStatusTone = 'info' | 'success' | 'muted' | 'warning' | 'danger';

export type SkillsStatus =
  | { kind: 'unknown' }
  | { kind: 'none' }
  /**
   * `shared` skills live in the home folder, so one update covers every project
   * using them; `project` skills can fall behind on their own.
   */
  | { kind: 'current' | 'outdated' | 'legacy-cleanup'; scope: 'shared' | 'project'; cliVersion: string | null };

/**
 * The update that brings stale skills up to the CLI's version: one
 * `openspec update` for this machine's shared skills, `openspec update <path>`
 * for the project's own, and `--force` to remove leftover 1.x files. Null when
 * nothing needs to run.
 */
export function skillsUpdateCommand(status: SkillsStatus, projectPath: string): string | null {
  if (status.kind === 'legacy-cleanup') return buildProjectForceUpdateCommand(projectPath);
  if (status.kind !== 'outdated') return null;
  return status.scope === 'shared' ? PROJECT_UPDATE_COMMAND : buildProjectUpdateCommand(projectPath);
}

export type ToolsStatus =
  | { kind: 'unknown' }
  | { kind: 'none' }
  | { kind: 'detected'; names: string[] };

export interface StoreStatus {
  isStoreRoot: boolean;
  pointerStoreId: string | null;
  referenceCount: number;
}

/** Which OpenSpec skills the active project uses, and whether they match the CLI. */
export function deriveSkillsStatus(
  snapshot: Pick<ProjectVersionStatusResponse, 'currentCliVersion' | 'projects' | 'machineSkills'> | null,
  projectPath: string | null,
): SkillsStatus {
  const entry = projectPath ? snapshot?.projects.find((candidate) => candidate.path === projectPath) : undefined;
  if (!snapshot || !entry || entry.status === 'unknown') {
    return { kind: 'unknown' };
  }
  if (!entry.skillsScope) {
    return { kind: 'none' };
  }

  const scope = entry.skillsScope;
  const base = { scope, cliVersion: snapshot.currentCliVersion };
  if (entry.status === 'legacy-cleanup') {
    return { kind: 'legacy-cleanup', ...base };
  }
  // The per-project check does not count shared files; those have their own status.
  const outdated =
    entry.status === 'update-available' ||
    (scope === 'shared' && snapshot.machineSkills.status === 'update-available');
  return { kind: outdated ? 'outdated' : 'current', ...base };
}

/** Detected tool integrations, named from the tool reference when it is loaded. */
export function deriveToolsStatus(
  availability: Pick<CommandAvailability, 'status' | 'integrations'> | null,
  loading: boolean,
  toolNames: Readonly<Record<string, string>>,
): ToolsStatus {
  if (loading || !availability || availability.status !== 'ready') {
    return { kind: 'unknown' };
  }

  const names = [...new Set(availability.integrations.map((integration) => integration.tool))]
    .map((tool) => toolNames[tool] ?? tool);
  return names.length > 0 ? { kind: 'detected', names } : { kind: 'none' };
}

/** The Store relationship, or null when the project has none. */
export function deriveStoreStatus(
  relationship: { isStoreRoot: boolean; pointerStoreId: string | null; referenceStoreIds: readonly string[] } | null,
): StoreStatus | null {
  if (!relationship) {
    return null;
  }
  const status = {
    isStoreRoot: relationship.isStoreRoot,
    pointerStoreId: relationship.pointerStoreId,
    referenceCount: relationship.referenceStoreIds.length,
  };
  return status.isStoreRoot || status.pointerStoreId !== null || status.referenceCount > 0 ? status : null;
}

export function skillsTone(status: SkillsStatus): ProjectStatusTone {
  switch (status.kind) {
    case 'current':
      return 'success';
    case 'outdated':
    case 'legacy-cleanup':
      return 'warning';
    default:
      return 'muted';
  }
}

export function toolsTone(status: ToolsStatus): ProjectStatusTone {
  return status.kind === 'detected' ? 'info' : 'muted';
}
