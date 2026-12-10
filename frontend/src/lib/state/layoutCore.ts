export type ExplorerSection = 'active-changes' | 'archive' | 'projects' | 'specs' | 'search' | 'validate';
export type ActivityPreset = 'projects' | 'home' | 'archive' | 'specs' | 'search' | 'validate';

/**
 * Explorer panels that stay open when the active tab changes, so opening a
 * document or switching projects (which resets the tabs) keeps the panel.
 */
export const STICKY_ACTIVITY_PRESETS: readonly ActivityPreset[] = ['projects', 'specs', 'search', 'validate'];

export function isStickyActivityPreset(preset: ActivityPreset): boolean {
  return STICKY_ACTIVITY_PRESETS.includes(preset);
}

export const LAYOUT_STORAGE_KEY = 'openspec-layout';
export const DEFAULT_EXPLORER_WIDTH = 280;
export const MIN_EXPLORER_WIDTH = 180;
export const MAX_EXPLORER_WIDTH = 600;
export const DEFAULT_OUTLINE_WIDTH = 240;
export const MIN_OUTLINE_WIDTH = 180;
export const MAX_OUTLINE_WIDTH = 400;
export const MIN_MAIN_VIEWER_WIDTH = 300;
export const ACTIVITY_BAR_WIDTH = 48;

export interface PersistedLayout {
  explorerCollapsed: boolean;
  rememberedExplorerWidth: number;
  outlineCollapsed: boolean;
  outlineWidth: number;
  sectionCollapsed: Record<ExplorerSection, boolean>;
}

type StoredLayout = {
  explorerCollapsed?: unknown;
  rememberedExplorerWidth?: unknown;
  outlineCollapsed?: unknown;
  outlineWidth?: unknown;
  sectionCollapsed?: Partial<Record<ExplorerSection, unknown>>;
};

export function clampExplorerWidth(width: number) {
  return Math.min(Math.max(width, MIN_EXPLORER_WIDTH), MAX_EXPLORER_WIDTH);
}

export function clampOutlineWidth(width: number) {
  return Math.min(Math.max(width, MIN_OUTLINE_WIDTH), MAX_OUTLINE_WIDTH);
}

/**
 * The widest the Outline Panel may be so the Main Viewer keeps its minimum
 * width, never below the panel's own minimum.
 */
export function getOutlineMaxWidth(viewportWidth: number, explorerWidth: number) {
  const available = viewportWidth - ACTIVITY_BAR_WIDTH - explorerWidth - MIN_MAIN_VIEWER_WIDTH;
  return Math.max(MIN_OUTLINE_WIDTH, Math.min(MAX_OUTLINE_WIDTH, available));
}

export function createDefaultSectionState(): Record<ExplorerSection, boolean> {
  return {
    'active-changes': false,
    archive: false,
    projects: true,
    specs: true,
    search: true,
    validate: true,
  };
}

export function createDefaultLayout(): PersistedLayout {
  return {
    explorerCollapsed: false,
    rememberedExplorerWidth: DEFAULT_EXPLORER_WIDTH,
    outlineCollapsed: false,
    outlineWidth: DEFAULT_OUTLINE_WIDTH,
    sectionCollapsed: createDefaultSectionState(),
  };
}

/** Read stored layout JSON, falling back to defaults per field. */
export function parsePersistedLayout(raw: string | null): PersistedLayout {
  const defaults = createDefaultLayout();
  if (!raw) {
    return defaults;
  }

  try {
    const parsed = JSON.parse(raw) as StoredLayout;
    const sectionCollapsed = createDefaultSectionState();

    for (const section of Object.keys(sectionCollapsed) as ExplorerSection[]) {
      if (typeof parsed.sectionCollapsed?.[section] === 'boolean') {
        sectionCollapsed[section] = parsed.sectionCollapsed[section] as boolean;
      }
    }

    return {
      explorerCollapsed: typeof parsed.explorerCollapsed === 'boolean' ? parsed.explorerCollapsed : defaults.explorerCollapsed,
      rememberedExplorerWidth: typeof parsed.rememberedExplorerWidth === 'number'
        ? clampExplorerWidth(parsed.rememberedExplorerWidth)
        : defaults.rememberedExplorerWidth,
      outlineCollapsed: typeof parsed.outlineCollapsed === 'boolean' ? parsed.outlineCollapsed : defaults.outlineCollapsed,
      outlineWidth: typeof parsed.outlineWidth === 'number'
        ? clampOutlineWidth(parsed.outlineWidth)
        : defaults.outlineWidth,
      sectionCollapsed,
    };
  } catch {
    return defaults;
  }
}

export function serializeLayout(layout: PersistedLayout): string {
  return JSON.stringify({
    explorerCollapsed: layout.explorerCollapsed,
    rememberedExplorerWidth: layout.rememberedExplorerWidth,
    outlineCollapsed: layout.outlineCollapsed,
    outlineWidth: layout.outlineWidth,
    sectionCollapsed: layout.sectionCollapsed,
  });
}
