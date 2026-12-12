import type { LifecycleActionsResult, LifecycleHookActions, Project } from './types/api';
import { FIXED_LABELS } from './uiText';
import type { PlanningSubsection } from './outlineEntries';

type PlanningContextNotice = {
  variant: 'error' | 'warning' | 'info' | null;
  title: string;
};

export type PlanningContextDisplayState =
  | {
      kind: 'parsed';
      notice: PlanningContextNotice;
      sourcePath: string;
      aiContext: string;
      artifactRules: Extract<Project['planningContext'], { status: 'parsed' }>['artifactRules'];
      workflowSchema: string;
    }
  | {
      kind: 'invalid';
      notice: PlanningContextNotice;
      sourcePath: string;
      parseErrors: string[];
      rawConfig: string;
    };

export function isParsedPlanningContext(
  planningContext: Project['planningContext'] | null | undefined
): planningContext is Extract<Project['planningContext'], { status: 'parsed' }> {
  return planningContext?.status === 'parsed';
}

export function isInvalidPlanningContext(
  planningContext: Project['planningContext'] | null | undefined
): planningContext is Extract<Project['planningContext'], { status: 'invalid' }> {
  return planningContext?.status === 'invalid';
}

export function getPlanningContextNotice(
  project: Pick<Project, 'migrationState' | 'planningContext'>,
  _localeVersion = 0
): PlanningContextNotice {
  if (isInvalidPlanningContext(project.planningContext)) {
    return {
      variant: 'error',
      title: FIXED_LABELS.dashboard.invalidConfig,
    };
  }

  if (project.migrationState === 'migration-needed') {
    return {
      variant: 'warning',
      title: FIXED_LABELS.dashboard.migrationNeeded,
    };
  }

  if (project.migrationState === 'legacy-present') {
    return {
      variant: 'info',
      title: FIXED_LABELS.dashboard.legacyDetected,
    };
  }

  return {
    variant: null,
    title: '',
  };
}

export function getPlanningContextDisplayState(
  project: Pick<Project, 'migrationState' | 'planningContext'>,
  localeVersion = 0
): PlanningContextDisplayState {
  const notice = getPlanningContextNotice(project, localeVersion);

  if (isInvalidPlanningContext(project.planningContext)) {
    return {
      kind: 'invalid',
      notice,
      sourcePath: project.planningContext.source.path,
      parseErrors: project.planningContext.parseErrors,
      rawConfig: project.planningContext.rawConfig,
    };
  }

  return {
    kind: 'parsed',
    notice,
    sourcePath: project.planningContext.source.path,
    aiContext: project.planningContext.aiContext,
    artifactRules: project.planningContext.artifactRules,
    workflowSchema: project.planningContext.workflowSchema,
  };
}

export type PlanningConfigKey = 'context' | 'rules' | 'schema' | 'lifecycle';

/** Where a planning context "open in editor" action points: the config file and a 1-based line. */
export interface PlanningConfigTarget {
  path: string;
  line: number;
}

/**
 * The config file line for a planning context section: the line of its
 * top-level key, or line 1 when the key is absent. For an invalid config,
 * the first parse error's line (or 1) regardless of the key.
 */
export function getPlanningConfigTarget(
  planningContext: Project['planningContext'] | null | undefined,
  key: PlanningConfigKey | null,
): PlanningConfigTarget | null {
  if (!planningContext) {
    return null;
  }
  if (isInvalidPlanningContext(planningContext)) {
    return { path: planningContext.source.path, line: planningContext.firstErrorLine ?? 1 };
  }
  const line = key ? planningContext.keyLines?.[key] : undefined;
  return { path: planningContext.source.path, line: line ?? 1 };
}

export type LifecycleSectionState =
  | { kind: 'hidden' }
  | { kind: 'empty'; target: PlanningConfigTarget }
  | { kind: 'invalid'; target: PlanningConfigTarget; issues: string[] }
  | { kind: 'list'; target: PlanningConfigTarget; hooks: LifecycleHookActions[] };

/** How the Lifecycle Actions section renders a lookup result; hidden until one arrives or when unavailable. */
export function getLifecycleSectionState(result: LifecycleActionsResult | null): LifecycleSectionState {
  if (!result || result.status === 'unavailable') {
    return { kind: 'hidden' };
  }
  const target = { path: result.configPath, line: result.line };
  if (result.status === 'invalid') {
    return { kind: 'invalid', target, issues: result.issues };
  }
  const hooks = result.hooks.filter((hook) => hook.actions.length > 0);
  return hooks.length > 0 ? { kind: 'list', target, hooks } : { kind: 'empty', target };
}

/**
 * The planning context subsections that render, in display order, for the
 * outline: parsed sections (Lifecycle Actions only when the CLI answers) or
 * the invalid-config diagnostics, then the legacy project.md when present.
 */
export function getShownPlanningSubsections(
  planningContext: Project['planningContext'] | null,
  lifecycleSection: LifecycleSectionState,
  hasLegacyProjectDoc: boolean,
  pointerProject = false,
): PlanningSubsection[] {
  const shown: PlanningSubsection[] = [];
  if (isParsedPlanningContext(planningContext)) {
    // A pointer project's AI context, rules, and schema are the Store's.
    if (!pointerProject) shown.push('aiContext', 'artifactRules', 'workflowSchema');
    if (lifecycleSection.kind !== 'hidden') shown.push('lifecycleActions');
  } else if (isInvalidPlanningContext(planningContext)) {
    shown.push('parseErrors', 'rawConfig');
  }
  if (hasLegacyProjectDoc) shown.push('legacyProjectDoc');
  return shown;
}
