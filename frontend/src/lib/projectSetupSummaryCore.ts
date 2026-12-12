import { planningSubsectionId } from './outlineEntries';
import {
  getPlanningContextNotice,
  isParsedPlanningContext,
  type LifecycleSectionState,
} from './projectPlanningContext';
import type { Project } from './types/api';
import { getWorkflowSchemaFallbackLabel } from './uiText';

/**
 * Whether the project plans in a Store: it declares `store:`, in any form the
 * WebUI reads, including one the CLI rejects. Its own config then holds little
 * more than the pointer, so its schema, AI context, and rules are the Store's.
 */
export function isPointerProject(
  project: Pick<Project, 'pointerStoreId' | 'pointerStoreCheckout'> | null,
): boolean {
  return Boolean(project && (project.pointerStoreId !== null || project.pointerStoreCheckout !== null));
}

/** The Dashboard's one-line summary of Project Setup; null parts are left out. */
export interface ProjectSetupSummary {
  schema: string | null;
  lifecycleActionCount: number | null;
}

export function getProjectSetupSummary(
  project: Pick<Project, 'planningContext'> | null,
  lifecycleSection: LifecycleSectionState,
  pointerProject = false,
): ProjectSetupSummary {
  const planningContext = project?.planningContext ?? null;
  // A pointer project's schema lives in the Store's config, not its own.
  const schema = !pointerProject && isParsedPlanningContext(planningContext)
    ? planningContext.workflowSchema || getWorkflowSchemaFallbackLabel()
    : null;

  // An action attached to several hooks is still one action.
  let lifecycleActionCount: number | null = null;
  if (lifecycleSection.kind === 'empty') {
    lifecycleActionCount = 0;
  } else if (lifecycleSection.kind === 'list') {
    lifecycleActionCount = new Set(lifecycleSection.hooks.flatMap((hook) => hook.actions.map((action) => action.id))).size;
  }

  return { schema, lifecycleActionCount };
}

export type ProjectSetupNoticeKind = 'invalid-config' | 'migration-needed' | 'legacy-present' | 'lifecycle-invalid';

export interface ProjectSetupNotice {
  kind: ProjectSetupNoticeKind;
  variant: 'error' | 'warning' | 'info';
  /** The Project Setup section that explains the problem. */
  section: string;
}

/** Project setup problems for the Dashboard, each pointing at its Project Setup section. */
export function getProjectSetupNotices(
  project: Pick<Project, 'migrationState' | 'planningContext'> | null,
  lifecycleSection: LifecycleSectionState,
): ProjectSetupNotice[] {
  if (!project) return [];
  const notices: ProjectSetupNotice[] = [];

  const configNotice = getPlanningContextNotice(project);
  if (configNotice.variant === 'error') {
    notices.push({ kind: 'invalid-config', variant: 'error', section: planningSubsectionId('parseErrors') });
  } else if (configNotice.variant === 'warning') {
    notices.push({ kind: 'migration-needed', variant: 'warning', section: planningSubsectionId('legacyProjectDoc') });
  } else if (configNotice.variant === 'info') {
    notices.push({ kind: 'legacy-present', variant: 'info', section: planningSubsectionId('legacyProjectDoc') });
  }

  if (lifecycleSection.kind === 'invalid') {
    notices.push({ kind: 'lifecycle-invalid', variant: 'warning', section: planningSubsectionId('lifecycleActions') });
  }

  return notices;
}
