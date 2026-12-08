import {
  clampExplorerWidth,
  clampOutlineWidth,
  LAYOUT_STORAGE_KEY,
  parsePersistedLayout,
  serializeLayout,
  type ExplorerSection,
  type PersistedLayout,
} from './layoutCore';

export type { ExplorerSection } from './layoutCore';
export type ActivityPreset = 'home' | 'archive' | 'specs' | 'search' | 'validate';
export type ResponsiveMode = 'narrow' | 'wide';
export type LayoutOverlay = 'project-selector' | 'add-project' | null;

export const DESKTOP_BREAKPOINT = 960;

const PRESET_SECTION_MAP: Record<ActivityPreset, ExplorerSection> = {
  home: 'active-changes',
  archive: 'archive',
  specs: 'specs',
  search: 'search',
  validate: 'validate',
};

const SECTION_PRESET_MAP: Record<ExplorerSection, ActivityPreset> = {
  'active-changes': 'home',
  archive: 'archive',
  specs: 'specs',
  search: 'search',
  validate: 'validate',
};

function getResponsiveMode(width: number): ResponsiveMode {
  if (width <= DESKTOP_BREAKPOINT) {
    return 'narrow';
  }

  return 'wide';
}

function createPresetSectionState(section: ExplorerSection) {
  return {
    'active-changes': section !== 'active-changes',
    // The default group holds only Active Changes and Archive, so the Home
    // preset keeps Archive open below Active Changes.
    archive: section !== 'archive' && section !== 'active-changes',
    specs: section !== 'specs',
    search: section !== 'search',
    validate: section !== 'validate',
  } as Record<ExplorerSection, boolean>;
}

function loadPersistedState(): PersistedLayout {
  if (typeof localStorage === 'undefined') {
    return parsePersistedLayout(null);
  }

  try {
    return parsePersistedLayout(localStorage.getItem(LAYOUT_STORAGE_KEY));
  } catch {
    return parsePersistedLayout(null);
  }
}

function savePersistedState(layout: PersistedLayout) {
  if (typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(layout));
  } catch {
    // Ignore storage errors.
  }
}

function createLayoutStore() {
  const persistedState = loadPersistedState();
  const initialResponsiveMode = typeof window === 'undefined' ? 'wide' : getResponsiveMode(window.innerWidth);

  const state = $state({
    explorerCollapsed: persistedState.explorerCollapsed,
    explorerWidth: persistedState.rememberedExplorerWidth,
    rememberedExplorerWidth: persistedState.rememberedExplorerWidth,
    activityPreset: 'home' as ActivityPreset,
    focusedSection: PRESET_SECTION_MAP.home,
    sectionCollapsed: persistedState.sectionCollapsed,
    responsiveMode: initialResponsiveMode,
    narrowDrawerOpen: false,
    outlineCollapsed: persistedState.outlineCollapsed,
    outlineWidth: persistedState.outlineWidth,
    outlineOverlayOpen: false,
    viewportWidth: typeof window === 'undefined' ? 1280 : window.innerWidth,
    overlay: null as LayoutOverlay,
  });

  let initialized = false;

  function persist() {
    savePersistedState({
      explorerCollapsed: state.explorerCollapsed,
      rememberedExplorerWidth: state.rememberedExplorerWidth,
      outlineCollapsed: state.outlineCollapsed,
      outlineWidth: state.outlineWidth,
      sectionCollapsed: state.sectionCollapsed,
    });
  }

  function applyResponsiveMode(width = typeof window === 'undefined' ? 1280 : window.innerWidth) {
    state.responsiveMode = getResponsiveMode(width);
    state.viewportWidth = width;

    if (state.responsiveMode !== 'narrow') {
      state.narrowDrawerOpen = false;
      state.outlineOverlayOpen = false;
    }
  }

  function focusSection(section: ExplorerSection) {
    state.activityPreset = SECTION_PRESET_MAP[section];
    state.focusedSection = section;
    state.sectionCollapsed = {
      ...state.sectionCollapsed,
      [section]: false,
    };
    persist();
  }

  function initialize() {
    if (initialized || typeof window === 'undefined') {
      return;
    }

    initialized = true;
    applyResponsiveMode(window.innerWidth);
    window.addEventListener('resize', () => applyResponsiveMode(window.innerWidth));
  }

  return {
    get explorerCollapsed() {
      return state.explorerCollapsed;
    },

    get explorerWidth() {
      return state.explorerCollapsed ? 0 : state.explorerWidth;
    },

    get rememberedExplorerWidth() {
      return state.rememberedExplorerWidth;
    },

    get activityPreset() {
      return state.activityPreset;
    },

    get focusedSection() {
      return state.focusedSection;
    },

    get sectionCollapsed() {
      return state.sectionCollapsed;
    },

    get responsiveMode() {
      return state.responsiveMode;
    },

    get narrowDrawerOpen() {
      return state.narrowDrawerOpen;
    },

    get overlay() {
      return state.overlay;
    },

    get outlineCollapsed() {
      return state.outlineCollapsed;
    },

    get outlineWidth() {
      return state.outlineWidth;
    },

    get outlineOverlayOpen() {
      return state.outlineOverlayOpen;
    },

    get viewportWidth() {
      return state.viewportWidth;
    },

    initialize,

    setExplorerCollapsed(collapsed: boolean) {
      state.explorerCollapsed = collapsed;

      if (!collapsed) {
        state.explorerWidth = state.rememberedExplorerWidth;
      }

      persist();
    },

    toggleExplorerCollapsed() {
      this.setExplorerCollapsed(!state.explorerCollapsed);
    },

    setExplorerWidth(width: number) {
      const clampedWidth = clampExplorerWidth(width);
      state.explorerWidth = clampedWidth;
      state.rememberedExplorerWidth = clampedWidth;
      state.explorerCollapsed = false;
      persist();
    },

    setActivityPreset(preset: ActivityPreset, options?: { openDrawerInNarrow?: boolean }) {
      const section = PRESET_SECTION_MAP[preset];

      state.activityPreset = preset;
      state.focusedSection = section;
      state.sectionCollapsed = createPresetSectionState(section);

      if (options?.openDrawerInNarrow !== false && state.responsiveMode === 'narrow') {
        state.narrowDrawerOpen = true;
      } else {
        state.explorerCollapsed = false;
        state.explorerWidth = state.rememberedExplorerWidth;
      }

      persist();
    },

    syncActivityPreset(preset: ActivityPreset) {
      if (state.activityPreset === 'specs' || state.activityPreset === 'search' || state.activityPreset === 'validate') {
        return;
      }

      state.activityPreset = preset;
      state.focusedSection = PRESET_SECTION_MAP[preset];
    },

    focusSection,

    setSectionCollapsed(section: ExplorerSection, collapsed: boolean) {
      state.sectionCollapsed = {
        ...state.sectionCollapsed,
        [section]: collapsed,
      };
      persist();
    },

    toggleSection(section: ExplorerSection) {
      this.setSectionCollapsed(section, !state.sectionCollapsed[section]);
    },

    setNarrowDrawerOpen(open: boolean) {
      state.narrowDrawerOpen = state.responsiveMode === 'narrow' ? open : false;
    },

    toggleNarrowDrawer() {
      this.setNarrowDrawerOpen(!state.narrowDrawerOpen);
    },

    setOutlineCollapsed(collapsed: boolean) {
      state.outlineCollapsed = collapsed;
      persist();
    },

    setOutlineWidth(width: number) {
      state.outlineWidth = clampOutlineWidth(width);
      persist();
    },

    setOutlineOverlayOpen(open: boolean) {
      state.outlineOverlayOpen = state.responsiveMode === 'narrow' ? open : false;
    },

    /** The Outline Panel toggle: collapses/reopens on desktop, opens the overlay when narrow. */
    toggleOutline() {
      if (state.responsiveMode === 'narrow') {
        this.setOutlineOverlayOpen(!state.outlineOverlayOpen);
      } else {
        this.setOutlineCollapsed(!state.outlineCollapsed);
      }
    },

    openOverlay(overlay: Exclude<LayoutOverlay, null>) {
      state.overlay = overlay;
    },

    closeOverlay() {
      state.overlay = null;
    },

    toggleOverlay(overlay: Exclude<LayoutOverlay, null>) {
      state.overlay = state.overlay === overlay ? null : overlay;
    },
  };
}

export const layoutStore = createLayoutStore();
layoutStore.initialize();
