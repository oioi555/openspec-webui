import type { ActivityPreset, ResponsiveMode } from '../../state/layout.svelte.ts';
import { decodeName, isArchivedChangeName } from '../../utils';

export type ActivityBarActiveSection = ActivityPreset | 'settings' | 'project-setup' | 'timeline';

export function activitySectionFromPath(path: string, archivedChangeNames: readonly string[]): ActivityPreset {
  // Spec tabs never move the highlight to Specs; only the Specs icon and Dashboard card show that panel.
  if (path === '/changes') {
    return 'archive';
  }

  if (path.startsWith('/changes/')) {
    const changeName = decodeName(path.slice('/changes/'.length));
    return isArchivedChangeName(changeName, archivedChangeNames) ? 'archive' : 'home';
  }

  return 'home';
}

interface ExplorerVisibilityContext {
  hasActiveProject: boolean;
  responsiveMode: ResponsiveMode;
  explorerCollapsed: boolean;
  narrowDrawerOpen: boolean;
}

interface PresetToggleContext extends ExplorerVisibilityContext {
  preset: ActivityPreset;
  /** The panel the Explorer shows, or would show when opened. */
  shownPreset: ActivityPreset;
  /** Settings, Project Setup, or the Timeline is the active tab. */
  singletonTabActive: boolean;
}

export function isActivityBarExplorerOpen({
  hasActiveProject,
  responsiveMode,
  explorerCollapsed,
  narrowDrawerOpen,
}: ExplorerVisibilityContext): boolean {
  if (!hasActiveProject) {
    return false;
  }

  return responsiveMode === 'narrow' ? narrowDrawerOpen : !explorerCollapsed;
}

/**
 * Whether a click on an Explorer icon closes the Explorer: when its own panel is
 * open, whatever the highlighted icon is. The Dashboard icon also opens the
 * Dashboard, so it closes nothing while Settings, Project Setup, or the
 * Timeline covers it.
 */
export function shouldToggleCurrentPreset({
  preset,
  shownPreset,
  singletonTabActive,
  hasActiveProject,
  responsiveMode,
  explorerCollapsed,
  narrowDrawerOpen,
}: PresetToggleContext): boolean {
  if (preset === 'home' && singletonTabActive) {
    return false;
  }

  return shownPreset === preset && isActivityBarExplorerOpen({
    hasActiveProject,
    responsiveMode,
    explorerCollapsed,
    narrowDrawerOpen,
  });
}
