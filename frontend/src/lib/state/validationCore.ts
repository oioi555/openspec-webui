import type { ValidationItem, ValidationItemStatus, ValidationItemType, ValidationResult } from '$lib/types/api';

export interface ValidationState {
  projectId: string | null;
  loading: boolean;
  result: ValidationResult | null;
  error: string | null;
  latestRunAt: string | null;
}

export type ValidationDashboardState = 'not-run' | 'running' | 'passed' | 'warning' | 'failed' | 'unknown';
export type ValidationDashboardIconVariant = 'info' | 'success' | 'muted' | 'warning' | 'danger';

export interface ValidationDashboardCopy {
  notRunPrimaryValue: string;
  notRunDescription: string;
  runningPrimaryValue: string;
  runningDescription: string;
  passedPrimaryValue: string;
  passedDescription: (lastRun: string | null) => string;
  failedPrimaryValue: (failedCount: number) => string;
  failedDescription: (failedCount: number, lastRun: string | null) => string;
  warningPrimaryValue: (warningCount: number) => string;
  warningDescription: (lastRun: string | null) => string;
  unknownPrimaryValue: string;
  unknownDescription: (error: string | null) => string;
}

export interface ValidationDashboardSummary {
  state: ValidationDashboardState;
  primaryValue: string;
  description: string;
  failedCount: number;
  iconVariant: ValidationDashboardIconVariant;
}

export interface ValidationDashboardSummaryOptions {
  copy: ValidationDashboardCopy;
  formatLastRun?: (runAt: string | null) => string | null;
}

export type ValidationTargetState = 'not-run' | 'passed' | 'info' | 'warning' | 'failed' | 'stale' | 'unknown';
export type ValidationListIconState = Extract<ValidationTargetState, 'passed' | 'info' | 'warning' | 'failed'>;
export type ValidationListIconKind = 'active-change' | 'archived-change' | 'spec' | 'project' | 'config' | 'unknown';

export interface ValidationTarget {
  type: ValidationItemType;
  name: string;
}

export interface ValidationTargetSummary {
  state: ValidationTargetState;
  item: ValidationItem | null;
  issueCount: number;
  issues: ValidationItem['issues'];
  lastRunAt: string | null;
}

export function deriveValidationListIconState(
  kind: ValidationListIconKind,
  state: ValidationTargetState,
): ValidationListIconState | null {
  if (kind === 'archived-change' || kind === 'project' || kind === 'config' || kind === 'unknown') {
    return null;
  }

  if (kind === 'active-change') {
    switch (state) {
      case 'failed':
      case 'warning':
      case 'info':
      case 'passed':
        return state;
      default:
        return null;
    }
  }

  if (kind === 'spec') {
    switch (state) {
      case 'failed':
      case 'warning':
      case 'info':
        return state;
      default:
        return null;
    }
  }

  return null;
}

export interface ValidationControllerDependencies {
  /** Optional external state object. When provided (e.g. a Svelte $state proxy), mutations trigger reactivity. */
  state?: ValidationState;
  getProjectId: () => string | null;
  runValidation: (options?: { strict: boolean; concurrency: number | null }) => Promise<ValidationResult>;
  getValidationOptions?: () => { strict: boolean; concurrency: number | null };
  getErrorMessage?: (cause: unknown) => string;
}

export interface ValidationController {
  readonly state: ValidationState;
  syncProject(): boolean;
  refresh(): Promise<ValidationResult | null>;
  reset(projectId?: string | null): void;
}

export function createDefaultValidationState(): ValidationState {
  return {
    projectId: null,
    loading: false,
    result: null,
    error: null,
    latestRunAt: null,
  };
}

export function createValidationRequestTracker() {
  let currentToken = 0;

  return {
    beginRequest() {
      currentToken += 1;
      return currentToken;
    },
    isCurrent(token: number) {
      return token === currentToken;
    },
    invalidate() {
      currentToken += 1;
      return currentToken;
    },
  };
}

export function shouldResetValidationState(currentProjectId: string | null, nextProjectId: string | null): boolean {
  return currentProjectId !== nextProjectId;
}

export function deriveValidationDashboardSummary(
  state: Pick<ValidationState, 'loading' | 'result' | 'error' | 'latestRunAt'>,
  options: ValidationDashboardSummaryOptions,
): ValidationDashboardSummary {
  const { copy, formatLastRun } = options;
  const failedCount = state.result?.summary.failed ?? 0;
  const lastRunSource = state.latestRunAt ?? state.result?.runAt ?? null;
  const lastRun = formatLastRun ? formatLastRun(lastRunSource) : lastRunSource;

  if (state.loading) {
    return {
      state: 'running',
      primaryValue: copy.runningPrimaryValue,
      description: copy.runningDescription,
      failedCount: 0,
      iconVariant: 'warning',
    };
  }

  if (!state.result) {
    if (state.error) {
      return {
        state: 'unknown',
        primaryValue: copy.unknownPrimaryValue,
        description: copy.unknownDescription(state.error),
        failedCount: 0,
        iconVariant: 'warning',
      };
    }

    return {
      state: 'not-run',
      primaryValue: copy.notRunPrimaryValue,
      description: copy.notRunDescription,
      failedCount: 0,
      iconVariant: 'muted',
    };
  }

  if (state.result.status === 'failed' || failedCount > 0) {
    return {
      state: 'failed',
      primaryValue: copy.failedPrimaryValue(failedCount),
      description: copy.failedDescription(failedCount, lastRun),
      failedCount,
      iconVariant: 'danger',
    };
  }

  // Warnings do not fail the run, but the summary must not look all clear.
  const warningCount = state.result.summary.statusCounts.warning;
  if (warningCount > 0) {
    return {
      state: 'warning',
      primaryValue: copy.warningPrimaryValue(warningCount),
      description: copy.warningDescription(lastRun),
      failedCount: 0,
      iconVariant: 'warning',
    };
  }

  return {
    state: 'passed',
    primaryValue: copy.passedPrimaryValue,
    description: copy.passedDescription(lastRun),
    failedCount: 0,
    iconVariant: 'success',
  };
}

export function findValidationItemByTypeAndName(
  result: ValidationResult | null,
  target: ValidationTarget,
): ValidationItem | null {
  if (!result || !target.name) {
    return null;
  }

  return result.items.find((item) => item.type === target.type && item.name === target.name) ?? null;
}

export function deriveValidationItemStatus(item: Pick<ValidationItem, 'valid' | 'issues'>): ValidationItemStatus {
  if (item.issues.some((issue) => issue.level === 'ERROR')) {
    return 'failed';
  }

  if (item.issues.some((issue) => issue.level === 'WARNING')) {
    return 'warning';
  }

  if (item.issues.some((issue) => issue.level === 'INFO')) {
    return 'info';
  }

  return item.valid ? 'passed' : 'failed';
}

export function deriveValidationTargetSummary(
  state: Pick<ValidationState, 'result' | 'error' | 'latestRunAt'>,
  target: ValidationTarget,
): ValidationTargetSummary {
  const lastRunAt = state.latestRunAt ?? state.result?.runAt ?? null;

  if (!state.result) {
    return {
      state: state.error ? 'unknown' : 'not-run',
      item: null,
      issueCount: 0,
      issues: [],
      lastRunAt,
    };
  }

  const item = findValidationItemByTypeAndName(state.result, target);
  if (!item) {
    return {
      state: 'stale',
      item: null,
      issueCount: 0,
      issues: [],
      lastRunAt,
    };
  }

  const issueCount = Math.max(item.issueCount, item.issues.length);
  const derivedStatus = item.status ?? deriveValidationItemStatus(item);

  return {
    state: derivedStatus,
    item,
    issueCount,
    issues: item.issues,
    lastRunAt,
  };
}

export function createValidationController(
  dependencies: ValidationControllerDependencies
): ValidationController {
  const state = dependencies.state ?? createDefaultValidationState();
  const requestTracker = createValidationRequestTracker();

  function reset(projectId = dependencies.getProjectId()) {
    state.projectId = projectId;
    state.loading = false;
    state.result = null;
    state.error = null;
    state.latestRunAt = null;
    requestTracker.invalidate();
  }

  function syncProject() {
    const nextProjectId = dependencies.getProjectId();
    if (!shouldResetValidationState(state.projectId, nextProjectId)) {
      return false;
    }

    reset(nextProjectId);
    return true;
  }

  async function refresh() {
    const projectId = dependencies.getProjectId();
    syncProject();

    if (!projectId) {
      state.loading = false;
      state.error = 'No active project selected';
      return null;
    }

    const token = requestTracker.beginRequest();
    state.projectId = projectId;
    state.loading = true;
    state.error = null;

    try {
      const options = dependencies.getValidationOptions?.();
      const result = await dependencies.runValidation(options);

      if (!requestTracker.isCurrent(token) || dependencies.getProjectId() !== projectId) {
        return null;
      }

      state.result = result;
      state.latestRunAt = result.runAt;
      return result;
    } catch (cause) {
      if (!requestTracker.isCurrent(token) || dependencies.getProjectId() !== projectId) {
        return null;
      }

      state.error = dependencies.getErrorMessage?.(cause) ?? (cause instanceof Error ? cause.message : 'Validation failed');
      return null;
    } finally {
      if (requestTracker.isCurrent(token) && dependencies.getProjectId() === projectId) {
        state.loading = false;
      }
    }
  }

  return {
    get state() {
      return state;
    },
    syncProject,
    refresh,
    reset,
  };
}
