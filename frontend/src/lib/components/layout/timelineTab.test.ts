import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

// The tab store is a rune module: the SSR loader compiles `.svelte.ts` files
// for the node test runner (see settingsTab.test.ts).
await register(new URL('./settings-ssr-loader.mjs', import.meta.url));

const { createTabsStore, tabStore, TIMELINE_TAB_ID } = await import('../../state/tabs.svelte.ts');
const { layoutStore } = await import('../../state/layout.svelte.ts');

test('openTimeline opens a single Timeline tab and focuses it again', () => {
  const tabs = createTabsStore();
  const opened = tabs.openTimeline();
  assert.equal(opened?.id, TIMELINE_TAB_ID);
  assert.equal(opened?.type, 'timeline');
  assert.equal(opened?.name, 'Timeline');
  assert.equal(opened?.path, '/timeline');

  tabs.focus('dashboard:home');
  assert.equal(tabs.activeTab.type, 'dashboard');
  tabs.openTimeline();
  assert.equal(tabs.activeTab.type, 'timeline');
  assert.equal(tabs.tabs.filter((tab) => tab.type === 'timeline').length, 1);
});

test('the Timeline forgets its view state however its tab is closed', () => {
  const ways: Array<[string, (tabs: ReturnType<typeof createTabsStore>) => unknown]> = [
    ['Close', (tabs) => tabs.close(TIMELINE_TAB_ID)],
    ['Close others', (tabs) => tabs.closeOthers('/specs/search')],
    ['Close all', (tabs) => tabs.closeAll()],
  ];
  for (const [name, close] of ways) {
    const tabs = createTabsStore();
    tabs.openTimeline();
    tabs.setViewerState(TIMELINE_TAB_ID, { mode: 'changes' });
    tabs.open('/specs/search');
    tabs.setViewerState('spec:search', { kept: true });
    close(tabs);
    assert.equal(tabs.tabs.some((tab) => tab.id === TIMELINE_TAB_ID), false, name);
    assert.equal(tabs.getViewerState(TIMELINE_TAB_ID), undefined, name);
    // A tab that stays keeps its state.
    const stays = tabs.tabs.some((tab) => tab.id === 'spec:search');
    assert.deepEqual(tabs.getViewerState('spec:search'), stays ? { kept: true } : undefined, name);
  }
});

test('a pinned Timeline keeps its view state when all other tabs are closed', () => {
  const tabs = createTabsStore();
  tabs.openTimeline();
  tabs.setViewerState(TIMELINE_TAB_ID, { mode: 'changes' });
  tabs.pin(TIMELINE_TAB_ID);
  tabs.closeAll();
  assert.deepEqual(tabs.getViewerState(TIMELINE_TAB_ID), { mode: 'changes' });
});

test('a direct path to /timeline falls back to the Dashboard, like /project-setup', () => {
  const tabs = createTabsStore();
  assert.equal(tabs.handlePath('/timeline', { history: 'none' })?.type, 'dashboard');
});

test('the Timeline hides the Explorer and the other tabs get it back', () => {
  layoutStore.setExplorerCollapsed(false);
  tabStore.openTimeline();
  assert.equal(layoutStore.explorerCollapsed, true);
  assert.equal(layoutStore.explorerWidth, 0);
  tabStore.focus('/');
  assert.equal(layoutStore.explorerCollapsed, false);
});

test('an Explorer that was closed before stays closed after the Timeline', () => {
  layoutStore.setExplorerCollapsed(true);
  tabStore.openTimeline();
  tabStore.focus('/');
  assert.equal(layoutStore.explorerCollapsed, true);
});

test('the Explorer can be opened and closed beside the Timeline', () => {
  layoutStore.setExplorerCollapsed(false);
  tabStore.openTimeline();
  layoutStore.setActivityPreset('specs');
  assert.equal(layoutStore.explorerCollapsed, false);
  layoutStore.toggleExplorerCollapsed();
  assert.equal(layoutStore.explorerCollapsed, true);
  // Closing it here is about the Timeline only.
  tabStore.focus('/');
  assert.equal(layoutStore.explorerCollapsed, false);

  // The next visit starts hidden again, as the Activity Bar asks for when the Timeline is left.
  tabStore.openTimeline();
  layoutStore.toggleExplorerCollapsed();
  tabStore.focus('/');
  layoutStore.forgetExplorerOverTimeline();
  tabStore.openTimeline();
  assert.equal(layoutStore.explorerCollapsed, true);
  tabStore.focus('/');
});
