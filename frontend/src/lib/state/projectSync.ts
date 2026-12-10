export interface ProjectSyncActions {
  prepareProjectScopedRefresh?: () => void;
  clearProjectScopedSearchState: () => void;
  clearProjectScopedValidationState?: () => void;
  resetTabsToDashboard: () => void;
  initializeData: () => Promise<void>;
  refreshCommandAvailability: () => Promise<void>;
}

export interface ProjectContextMessageActions extends ProjectSyncActions {
  messageType: 'project:bound' | 'connection:init';
  currentActiveProjectId: string | null;
  announcedActiveProjectId: string | null;
  shouldIgnoreRefreshUntilBound?: boolean;
}

export interface ProjectBoundActions extends ProjectSyncActions {
  activeProjectId: string | null;
  wasIgnoringRefreshUntilBound?: boolean;
  stopIgnoringRefreshUntilBound?: () => void;
  applyProjectBound: (projectId: string | null) => void;
  completeProjectBound: (projectId: string | null) => void;
}

export async function reinitializeProjectScopedState(actions: ProjectSyncActions): Promise<void> {
  actions.prepareProjectScopedRefresh?.();
  actions.clearProjectScopedSearchState();
  actions.clearProjectScopedValidationState?.();
  actions.resetTabsToDashboard();
  await actions.initializeData();
  await actions.refreshCommandAvailability();
}

export async function handleProjectContextMessage(
  actions: ProjectContextMessageActions
): Promise<boolean> {
  if (actions.messageType === 'connection:init' && actions.shouldIgnoreRefreshUntilBound) {
    return false;
  }

  if (
    actions.messageType === 'connection:init' &&
    actions.currentActiveProjectId === actions.announcedActiveProjectId
  ) {
    return false;
  }

  await reinitializeProjectScopedState(actions);
  return true;
}

export async function handleProjectBoundMessage(actions: ProjectBoundActions): Promise<void> {
  actions.applyProjectBound(actions.activeProjectId);

  if (actions.wasIgnoringRefreshUntilBound) {
    actions.stopIgnoringRefreshUntilBound?.();
  }

  try {
    await reinitializeProjectScopedState(actions);
  } finally {
    actions.completeProjectBound(actions.activeProjectId);
  }
}
