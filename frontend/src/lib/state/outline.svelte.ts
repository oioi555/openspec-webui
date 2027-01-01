import { tick, untrack } from 'svelte';
import { tabStore } from './tabs.svelte.ts';
import { pickCurrentEntry, selectOutline, type OutlineContent, type OutlineEntry } from './outlineCore';

export type { OutlineEntry, OutlineRelated, AffectedSpecEntry, OutlineContent } from './outlineCore';

function createOutlineStore() {
  const state = $state({
    contents: {} as Record<string, OutlineContent>,
    currentId: null as string | null,
  });

  // The Main Viewer's scroll area, and the one a view such as the Timeline
  // brings inside it. The innermost one is what the operator scrolls.
  let scrollRoots: HTMLElement[] = [];
  let scrollRoot: HTMLElement | null = null;
  let frame = 0;
  // After a click, keep the chosen entry current until the scroll settles,
  // so a short final section is not overridden mid-scroll.
  let lockTimer: ReturnType<typeof setTimeout> | null = null;

  function releaseLockSoon() {
    if (lockTimer) {
      clearTimeout(lockTimer);
    }
    lockTimer = setTimeout(() => {
      lockTimer = null;
    }, 150);
  }

  function findElement(id: string): HTMLElement | null {
    if (!scrollRoot) {
      return null;
    }
    return scrollRoot.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  }

  function updateCurrent() {
    frame = 0;
    if (!scrollRoot) {
      return;
    }
    // A sticky header inside the area covers its top, which `scroll-padding-top` states.
    const covered = Number.parseFloat(getComputedStyle(scrollRoot).scrollPaddingTop) || 0;
    const rootTop = scrollRoot.getBoundingClientRect().top + covered;
    const entries = selectOutline(state.contents, tabStore.activeTab.id).entries;
    const tops = entries.map((entry) => {
      const element = findElement(entry.id);
      return { id: entry.id, top: element ? element.getBoundingClientRect().top - rootTop : null };
    });
    state.currentId = pickCurrentEntry(tops);
  }

  function handleScroll() {
    if (lockTimer) {
      releaseLockSoon();
      return;
    }
    scheduleUpdate();
  }

  function scheduleUpdate() {
    if (frame || typeof requestAnimationFrame === 'undefined') {
      return;
    }
    frame = requestAnimationFrame(updateCurrent);
  }

  return {
    /** Outline of the active tab. */
    get current(): OutlineContent {
      return selectOutline(state.contents, tabStore.activeTab.id);
    },

    get currentId() {
      return state.currentId;
    },

    /** Publish the outline of a tab; content for inactive tabs is kept but not shown. */
    publish(tabId: string, content: OutlineContent) {
      // Viewers publish from an effect. Reading `contents` there without
      // `untrack` would make that effect depend on the value it writes.
      state.contents = { ...untrack(() => state.contents), [tabId]: content };
      scheduleUpdate();
    },

    /** Attach a scroll container of the Main Viewer; returns a detach function. */
    attachScrollRoot(root: HTMLElement) {
      const useInnermost = () => {
        scrollRoot = scrollRoots.find((one) => !scrollRoots.some((other) => other !== one && one.contains(other))) ?? null;
      };
      scrollRoots = [...scrollRoots, root];
      useInnermost();
      root.addEventListener('scroll', handleScroll, { passive: true });
      scheduleUpdate();
      return () => {
        root.removeEventListener('scroll', handleScroll);
        scrollRoots = scrollRoots.filter((one) => one !== root);
        useInnermost();
      };
    },

    /** Recompute the current entry, e.g. after the active tab re-rendered. */
    refreshCurrent: scheduleUpdate,

    /** Reveal an entry's section if needed, then scroll to it. */
    async select(entry: OutlineEntry) {
      state.currentId = entry.id;
      if (entry.reveal) {
        await entry.reveal();
        await tick();
      }
      return this.scrollTo(entry.id);
    },

    /** Find an entry of the active tab's outline by id. */
    findEntry(id: string) {
      return selectOutline(state.contents, tabStore.activeTab.id).entries.find((entry) => entry.id === id) ?? null;
    },

    /** Scroll the Main Viewer to an entry's element and mark it current. */
    scrollTo(id: string, behavior: ScrollBehavior = 'smooth') {
      const element = findElement(id);
      if (!element) {
        return false;
      }
      state.currentId = id;
      releaseLockSoon();
      element.scrollIntoView({ behavior, block: 'start' });
      return true;
    },
  };
}

export const outlineStore = createOutlineStore();
