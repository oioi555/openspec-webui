import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  activitySectionFromPath,
  isActivityBarExplorerOpen,
  shouldToggleCurrentPreset,
} from './activityBarController';

test('activity section follows an open original-name Change into the archive', () => {
  const path = '/changes/fix-tab-icon';

  assert.equal(activitySectionFromPath(path, []), 'home');
  assert.equal(activitySectionFromPath(path, ['2026-04-10-fix-tab-icon']), 'archive');
});

test('same-section clicks only toggle when the explorer surface is currently open', () => {
  assert.equal(
    shouldToggleCurrentPreset({
      preset: 'home',
      shownPreset: 'home',
      singletonTabActive: false,
      hasActiveProject: true,
      responsiveMode: 'wide',
      explorerCollapsed: false,
      narrowDrawerOpen: false,
    }),
    true
  );

  assert.equal(
    shouldToggleCurrentPreset({
      preset: 'archive',
      shownPreset: 'archive',
      singletonTabActive: false,
      hasActiveProject: true,
      responsiveMode: 'narrow',
      explorerCollapsed: false,
      narrowDrawerOpen: true,
    }),
    true
  );

  assert.equal(
    shouldToggleCurrentPreset({
      preset: 'specs',
      shownPreset: 'specs',
      singletonTabActive: false,
      hasActiveProject: true,
      responsiveMode: 'wide',
      explorerCollapsed: true,
      narrowDrawerOpen: false,
    }),
    false
  );

  assert.equal(
    shouldToggleCurrentPreset({
      preset: 'home',
      shownPreset: 'home',
      singletonTabActive: false,
      hasActiveProject: true,
      responsiveMode: 'narrow',
      explorerCollapsed: false,
      narrowDrawerOpen: false,
    }),
    false
  );

  assert.equal(
    shouldToggleCurrentPreset({
      preset: 'home',
      shownPreset: 'home',
      singletonTabActive: false,
      hasActiveProject: false,
      responsiveMode: 'wide',
      explorerCollapsed: false,
      narrowDrawerOpen: false,
    }),
    false
  );
});

test('an Explorer icon closes its own open panel under Settings, Project Setup, and the Timeline too', () => {
  const open = {
    singletonTabActive: true,
    hasActiveProject: true,
    responsiveMode: 'wide',
    explorerCollapsed: false,
    narrowDrawerOpen: false,
  } as const;
  assert.equal(shouldToggleCurrentPreset({ ...open, preset: 'specs', shownPreset: 'specs' }), true);
  assert.equal(shouldToggleCurrentPreset({ ...open, preset: 'archive', shownPreset: 'specs' }), false);
  assert.equal(shouldToggleCurrentPreset({ ...open, preset: 'specs', shownPreset: 'specs', explorerCollapsed: true }), false);
  // The Dashboard icon has to bring the Dashboard back first.
  assert.equal(shouldToggleCurrentPreset({ ...open, preset: 'home', shownPreset: 'home' }), false);
  assert.equal(shouldToggleCurrentPreset({ ...open, preset: 'home', shownPreset: 'home', singletonTabActive: false }), true);
});

test('activity bar explorer-open helper ignores persisted explorer state when no project is active', () => {
  assert.equal(
    isActivityBarExplorerOpen({
      hasActiveProject: false,
      responsiveMode: 'wide',
      explorerCollapsed: false,
      narrowDrawerOpen: true,
    }),
    false
  );
});

test('isActivityBarExplorerOpen returns correct state for narrow and wide modes with active project', () => {
  // narrow + drawer open → explorer visible
  assert.equal(
    isActivityBarExplorerOpen({
      hasActiveProject: true,
      responsiveMode: 'narrow',
      explorerCollapsed: false,
      narrowDrawerOpen: true,
    }),
    true
  );

  // narrow + drawer closed → explorer hidden
  assert.equal(
    isActivityBarExplorerOpen({
      hasActiveProject: true,
      responsiveMode: 'narrow',
      explorerCollapsed: false,
      narrowDrawerOpen: false,
    }),
    false
  );

  // wide + pane expanded → explorer visible
  assert.equal(
    isActivityBarExplorerOpen({
      hasActiveProject: true,
      responsiveMode: 'wide',
      explorerCollapsed: false,
      narrowDrawerOpen: false,
    }),
    true
  );

  // wide + pane collapsed → explorer hidden
  assert.equal(
    isActivityBarExplorerOpen({
      hasActiveProject: true,
      responsiveMode: 'wide',
      explorerCollapsed: true,
      narrowDrawerOpen: false,
    }),
    false
  );
});

test('activity bar no longer wires the bottom control to the project selector overlay', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');

  assert.equal(source.includes("layoutStore.openOverlay('project-selector')"), false);
  assert.equal(source.includes("layoutStore.overlay === 'project-selector'"), false);
  assert.match(source, /shouldToggleCurrentPreset/);
  assert.match(source, /FIXED_LABELS\.appName/);
});

test('ActivityBar shows a search highlight-state dot only while highlight mode is enabled for a valid query', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');

  assert.match(source, /import \{ uiPreferencesStore \} from '\$lib\/state\/uiPreferences\.svelte\.ts';/);
  assert.match(source, /let searchHighlightActive = \$derived/);
  assert.match(source, /uiPreferencesStore\.searchHighlightsEnabled && searchStore\.query\.length >= 2/);
  assert.match(source, /class=\{`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors \$\{buttonClass\('search'\)\}`\}/);
  assert.match(source, /\{#if searchHighlightActive\}/);
  assert.match(source, /absolute right-1 top-1 inline-flex size-2 rounded-full border border-warning-border bg-warning-bg/);
});

test('spec tabs do not move the highlight to Specs', () => {
  assert.equal(activitySectionFromPath('/specs/authentication', []), 'home');
  assert.equal(activitySectionFromPath(`/specs/${encodeURIComponent('network/auth/token')}`, []), 'home');
  assert.equal(activitySectionFromPath('/specs', []), 'home');
});

test('preset sync leaves the Projects, Specs, Search, and Validation panels in place', async () => {
  const layoutSource = await readFile(new URL('../../state/layout.svelte.ts', import.meta.url), 'utf8');
  const dashboardSource = await readFile(new URL('../../views/Dashboard.svelte', import.meta.url), 'utf8');

  // Which presets are sticky is covered by layoutCore.test.ts.
  assert.match(
    layoutSource,
    /syncActivityPreset\(preset: ActivityPreset\) \{\s*if \(isStickyActivityPreset\(state\.activityPreset\)\) \{\s*return;/
  );
  assert.doesNotMatch(dashboardSource, /focusSection\('specs'\)/);
  assert.match(dashboardSource, /function focusSpecsSection\(\) \{\s*layoutStore\.setActivityPreset\('specs'\);/);
});

test('ActivityBar puts the Explorer toggle in a 48px top cell and Projects first', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');
  const top = source.slice(source.indexOf('data-testid="activity-bar-top"'), source.indexOf('data-testid="activity-projects"'));

  // The top cell has the tab bar's height and look, and holds the toggle or the app icon.
  assert.match(source, /'flex h-\[49px\] shrink-0 items-center justify-center border-b border-border bg-card'/);
  assert.match(top, /onclick=\{toggleExplorer\}/);
  assert.match(top, /<PanelLeftClose class="h-5 w-5" \/>/);
  assert.match(top, /src=\{assetUrl\('app-icon\.svg'\)\}/);
  // The right border runs below the band only, so the cell joins the Explorer header.
  assert.match(source, /<div class="flex min-h-0 flex-1 flex-col items-center border-r border-border bg-secondary\/70 py-2">/);

  // Projects comes first, then a separator, then Dashboard.
  const projects = source.indexOf("onclick={() => openPreset('projects')}");
  const dashboard = source.indexOf("onclick={() => openPreset('home')}");
  assert.ok(projects > 0 && projects < dashboard);
  assert.match(source.slice(projects, dashboard), /<hr class="border-foreground\/30" \/>/);
  assert.match(source, /<Tooltip\.Content side="right">\{FIXED_LABELS\.common\.projects\}<\/Tooltip\.Content>/);
  assert.match(source, /aria-label=\{FIXED_LABELS\.common\.projects\}/);

  // Project Setup and then Settings are the controls left at the bottom.
  const bottom = source.slice(source.indexOf('<div class="mt-auto flex flex-col gap-3">'));
  assert.match(bottom, /tabStore\.openSettings\(\)/);
  assert.ok(bottom.indexOf('tabStore.openProjectSetup()') > 0);
  assert.ok(bottom.indexOf('tabStore.openProjectSetup()') < bottom.indexOf('tabStore.openSettings()'));
  assert.doesNotMatch(bottom, /toggleExplorer/);
});

test('Project Setup control opens its tab, keeps the preset, and has its own icon and fixed tooltip', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');
  const bottom = source.slice(source.indexOf('<div class="mt-auto flex flex-col gap-3">'));
  const control = bottom.slice(0, bottom.indexOf('tabStore.openSettings()'));
  // It opens the tab only: no preset change, unlike the explorer controls.
  assert.match(control, /onclick=\{\(\) => tabStore\.openProjectSetup\(\)\}/);
  assert.doesNotMatch(control, /openPreset/);
  // A folder with a gear, not the Settings gear.
  assert.match(control, /<FolderCog class="h-5 w-5" \/>/);
  assert.doesNotMatch(control, /<Settings /);
  assert.match(control, /aria-label=\{FIXED_LABELS\.common\.projectSetup\}/);
  assert.match(control, /<Tooltip\.Content side="right">\{FIXED_LABELS\.common\.projectSetup\}<\/Tooltip\.Content>/);
  assert.match(control, /buttonClass\('project-setup'\)/);
  // Highlighted from the active tab type, as Settings is.
  assert.match(source, /if \(tabStore\.activeTab\.type === 'project-setup'\) \{\s*return 'project-setup';\s*\}/);
});

test('Timeline control follows Specs, opens its tab, and toggles the Explorer on the Timeline', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');
  const specs = source.indexOf("onclick={() => openPreset('specs')}");
  const timeline = source.indexOf('onclick={openTimeline}');
  assert.ok(specs > 0 && specs < timeline && timeline < source.indexOf('onclick={openSearch}'));
  const control = source.slice(specs, timeline);
  assert.doesNotMatch(control, /<hr /);
  assert.match(control, /buttonClass\('timeline'\)/);
  assert.match(control, /aria-label=\{FIXED_LABELS\.common\.timeline\}/);
  assert.match(source, /<Tooltip\.Content side="right">\{FIXED_LABELS\.common\.timeline\}<\/Tooltip\.Content>/);
  assert.match(source, /if \(tabStore\.activeTab\.type === 'timeline'\) \{\s*toggleExplorer\(\);\s*return;/);
  // Once a panel is open beside the Timeline, that panel's icon is highlighted.
  assert.match(source, /if \(tabStore\.activeTab\.type === 'timeline' && !explorerOpen\) \{\s*return 'timeline';\s*\}/);
});

test('Tooltips are as wide as their text, so short labels stay on one line in any locale', async () => {
  const source = await readFile(new URL('../ui/tooltip/tooltip-content.svelte', import.meta.url), 'utf8');
  assert.match(source, /'absolute z-50 w-max max-w-xs /);
});

test('Dashboard icon shows the number of active changes', async () => {
  const source = await readFile(new URL('./ActivityBar.svelte', import.meta.url), 'utf8');
  assert.match(source, /\{#if activeChanges\.value\.length > 0\}/);
  assert.match(source, /data-testid="activity-bar-active-changes-count"/);
  assert.match(source, /\{Math\.min\(activeChanges\.value\.length, 99\)\}/);
});
