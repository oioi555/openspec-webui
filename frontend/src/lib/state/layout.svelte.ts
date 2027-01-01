import {
  clampExplorerWidth,
  clampOutlineWidth,
  isStickyActivityPreset,
  LAYOUT_STORAGE_KEY,
  parsePersistedLayout,
  serializeLayout,
  type ActivityPreset,
  type ExplorerSection,
  type PersistedLayout,
} from './layoutCore';
import { tabStore } from './tabs.svelte.ts';

export type { ActivityPreset, ExplorerSection } from './layoutCore';
export type ResponsiveMode = 'narrow' | 'wide';
export type LayoutOverlay = 'add-project' | null;

export const DESKTOP_BREAKPOINT = 960;

const PRESET_SECTION_MAP: Record<ActivityPreset, ExplorerSection> = {
  projects: 'projects',
  home: 'active-changes',
  archive: 'archive',
  specs: 'specs',
  search: 'search',
  validate: 'validate',
};

const SECTION_PRESET_MAP: Record<ExplorerSection, ActivityPreset> = {
  'active-changes': 'home',
  archive: 'archive',
  projects: 'projects',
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
    responsiveMode: initialResponsiveMode,
    narrowDrawerOpen: false,
    outlineCollapsed: persistedState.outlineCollapsed,
    outlineWidth: persistedState.outlineWidth,
    outlineOverlayOpen: false,
    viewportWidth: typeof window === 'undefined' ? 1280 : window.innerWidth,
    overlay: null as LayoutOverlay,
    /** The operator opened the Explorer while the Timeline, which hides it, is shown. */
    explorerOpenOverTimeline: false,
  });

  /** The Timeline has no Explorer panel and needs the width, so its tab hides the Explorer. */
  function timelineHidesExplorer() {
    return tabStore.activeTab.type === 'timeline';
  }

  function isExplorerCollapsed() {
    return timelineHidesExplorer() ? !state.explorerOpenOverTimeline : state.explorerCollapsed;
  }

  function openExplorer() {
    state.explorerOpenOverTimeline = timelineHidesExplorer();
    state.explorerCollapsed = false;
  }

  let initialized = false;

  function persist() {
    savePersistedState({
      explorerCollapsed: state.explorerCollapsed,
      rememberedExplorerWidth: state.rememberedExplorerWidth,
      outlineCollapsed: state.outlineCollapsed,
      outlineWidth: state.outlineWidth,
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
      return isExplorerCollapsed();
    },

    get explorerWidth() {
      return isExplorerCollapsed() ? 0 : state.explorerWidth;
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
      if (!collapsed) {
        openExplorer();
        state.explorerWidth = state.rememberedExplorerWidth;
      } else if (timelineHidesExplorer()) {
        // Only for the Timeline: the other tabs keep their Explorer.
        state.explorerOpenOverTimeline = false;
      } else {
        state.explorerCollapsed = true;
      }

      persist();
    },

    toggleExplorerCollapsed() {
      this.setExplorerCollapsed(!isExplorerCollapsed());
    },

    /** Hide the Explorer again the next time the Timeline is shown. */
    forgetExplorerOverTimeline() {
      state.explorerOpenOverTimeline = false;
    },

    setExplorerWidth(width: number) {
      const clampedWidth = clampExplorerWidth(width);
      state.explorerWidth = clampedWidth;
      state.rememberedExplorerWidth = clampedWidth;
      openExplorer();
      persist();
    },

    setActivityPreset(preset: ActivityPreset, options?: { openDrawerInNarrow?: boolean }) {
      const section = PRESET_SECTION_MAP[preset];

      state.activityPreset = preset;
      state.focusedSection = section;

      if (options?.openDrawerInNarrow !== false && state.responsiveMode === 'narrow') {
        state.narrowDrawerOpen = true;
      } else {
        openExplorer();
        state.explorerWidth = state.rememberedExplorerWidth;
      }

      persist();
    },

    syncActivityPreset(preset: ActivityPreset) {
      if (isStickyActivityPreset(state.activityPreset)) {
        return;
      }

      state.activityPreset = preset;
      state.focusedSection = PRESET_SECTION_MAP[preset];
    },

    focusSection,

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
