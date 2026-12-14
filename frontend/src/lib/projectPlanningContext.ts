import type { LifecycleActionsResult, LifecycleHookActions, OperationGuidance, PresetLink, Project } from './types/api';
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

export type PlanningConfigKey = 'context' | 'rules' | 'operations' | 'schema' | 'lifecycle' | 'presets';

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

/** A linked preset's lifecycle actions, shown after the project's own. */
export interface PresetActionGroup {
  name: string;
  hooks: LifecycleHookActions[];
}

export type LifecycleSectionState =
  | { kind: 'hidden' }
  | { kind: 'empty'; target: PlanningConfigTarget }
  | { kind: 'invalid'; target: PlanningConfigTarget; issues: string[] }
  | { kind: 'preset-error'; target: PlanningConfigTarget; issues: string[]; fix: string | null }
  | { kind: 'list'; target: PlanningConfigTarget; hooks: LifecycleHookActions[]; presets: PresetActionGroup[] };

function withActions(hooks: LifecycleHookActions[]): LifecycleHookActions[] {
  return hooks.filter((hook) => hook.actions.length > 0);
}

/** How the Lifecycle Actions section renders a lookup result; hidden until one arrives or when unavailable. */
export function getLifecycleSectionState(result: LifecycleActionsResult | null): LifecycleSectionState {
  if (!result || result.status === 'unavailable') {
    return { kind: 'hidden' };
  }
  const target = { path: result.configPath, line: result.line };
  if (result.status === 'invalid') {
    return { kind: 'invalid', target, issues: result.issues };
  }
  if (result.status === 'preset-error') {
    return { kind: 'preset-error', target, issues: result.issues, fix: result.fix };
  }
  const hooks = withActions(result.hooks);
  const presets = (result.presets ?? []).flatMap((preset): PresetActionGroup[] => {
    if (!('hooks' in preset)) return [];
    const presetHooks = withActions(preset.hooks);
    return presetHooks.length > 0 ? [{ name: preset.name, hooks: presetHooks }] : [];
  });
  return hooks.length > 0 || presets.length > 0 ? { kind: 'list', target, hooks, presets } : { kind: 'empty', target };
}

/**
 * How many lifecycle actions a section lists, or null when unknown. An action
 * attached to several hooks is still one action; a preset's actions count
 * apart from the project's, even under the same id.
 */
export function countLifecycleActions(section: LifecycleSectionState): number | null {
  if (section.kind === 'empty') return 0;
  if (section.kind !== 'list') return null;
  const ids = (hooks: LifecycleHookActions[]) => new Set(hooks.flatMap((hook) => hook.actions.map((action) => action.id))).size;
  return ids(section.hooks) + section.presets.reduce((total, preset) => total + ids(preset.hooks), 0);
}

/** A preset problem the CLI reports; `name` is null when the whole lookup failed. */
export interface PresetProblem {
  name: string | null;
  issues: string[];
  fix: string | null;
}

/** Preset problems in a lifecycle lookup: a failed lookup, or the presets whose actions could not be combined. */
export function getPresetProblems(result: LifecycleActionsResult | null): PresetProblem[] {
  if (result?.status === 'preset-error') {
    return [{ name: null, issues: result.issues, fix: result.fix }];
  }
  if (result?.status !== 'ok') return [];
  return (result.presets ?? []).flatMap((preset): PresetProblem[] =>
    'error' in preset ? [{ name: preset.name, issues: preset.error.issues, fix: preset.error.fix }] : [],
  );
}

/**
 * The default preset's part of the context new changes get. The CLI merges it
 * before the project's own, separated by a blank line. Any other shape gives
 * nothing, so an unknown format never shows a wrong split.
 */
export function splitPresetContext(merged: string, own: string): string {
  const all = merged.trim();
  const mine = own.trim();
  if (!all || all === mine) return '';
  if (!mine) return all;
  const suffix = `\n\n${mine}`;
  return all.endsWith(suffix) ? all.slice(0, -suffix.length).trim() : '';
}

/** The `operations:` guidance of a parsed config, or none. */
export function getOperationGuidance(planningContext: Project['planningContext'] | null | undefined): OperationGuidance[] {
  return isParsedPlanningContext(planningContext) ? (planningContext.operationGuidance ?? []) : [];
}

/** The preset links of a parsed config, or none. */
export function getPresetLinks(planningContext: Project['planningContext'] | null | undefined): PresetLink[] {
  return isParsedPlanningContext(planningContext) ? (planningContext.presetLinks ?? []) : [];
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
    // A pointer project's AI context, rules, operation guidance, and schema are the Store's.
    if (!pointerProject) shown.push('presets', 'aiContext', 'artifactRules', 'operationGuidance', 'workflowSchema');
    if (lifecycleSection.kind !== 'hidden') shown.push('lifecycleActions');
  } else if (isInvalidPlanningContext(planningContext)) {
    shown.push('parseErrors', 'rawConfig');
  }
  if (hasLegacyProjectDoc) shown.push('legacyProjectDoc');
  return shown;
}
