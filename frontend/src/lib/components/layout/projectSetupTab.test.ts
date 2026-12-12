import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
import { test } from 'node:test';

// The tab store is a rune module: the SSR loader compiles `.svelte.ts` files
// for the node test runner (see settingsTab.test.ts).
await register(new URL('./settings-ssr-loader.mjs', import.meta.url));

const { createTabsStore, PROJECT_SETUP_TAB_ID } = await import('../../state/tabs.svelte.ts');
type ProjectSetupViewerState = import('../../state/tabs.svelte.ts').ProjectSetupViewerState;

test('openProjectSetup opens a single Project Setup tab and focuses it again', () => {
  const tabs = createTabsStore();
  const opened = tabs.openProjectSetup();
  assert.equal(opened?.id, PROJECT_SETUP_TAB_ID);
  assert.equal(opened?.type, 'project-setup');
  assert.equal(opened?.name, 'Project Setup');
  assert.equal(opened?.path, '/project-setup');
  assert.equal(tabs.activeTab.type, 'project-setup');

  tabs.focus('dashboard:home');
  assert.equal(tabs.activeTab.type, 'dashboard');
  tabs.openProjectSetup();
  assert.equal(tabs.activeTab.type, 'project-setup');
  assert.equal(tabs.tabs.filter((tab) => tab.type === 'project-setup').length, 1);
});

test('openProjectSetup records the requested section with a fresh request key', async () => {
  const tabs = createTabsStore();
  tabs.openProjectSetup({ initialSection: 'planning-parse-errors' });
  const first = tabs.getViewerState<ProjectSetupViewerState>(PROJECT_SETUP_TAB_ID);
  assert.equal(first?.initialSection, 'planning-parse-errors');
  assert.equal(typeof first?.requestKey, 'number');

  await new Promise((resolve) => setTimeout(resolve, 2));
  tabs.openProjectSetup({ initialSection: 'planning-lifecycle-actions' });
  const second = tabs.getViewerState<ProjectSetupViewerState>(PROJECT_SETUP_TAB_ID);
  assert.equal(second?.initialSection, 'planning-lifecycle-actions');
  assert.ok((second?.requestKey ?? 0) > (first?.requestKey ?? 0));
});

test('a direct path to /project-setup falls back to the Dashboard, like /settings', () => {
  const tabs = createTabsStore();
  const settings = tabs.handlePath('/settings', { history: 'none' });
  assert.equal(settings?.type, 'dashboard');
  const projectSetup = tabs.handlePath('/project-setup', { history: 'none' });
  assert.equal(projectSetup?.type, 'dashboard');
});

test('Project Setup has a fixed English label', async () => {
  const source = await readFile(new URL('../../uiText.ts', import.meta.url), 'utf8');
  assert.match(source, /projectSetup: 'Project Setup'/);
});
