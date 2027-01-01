import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Source-assertion tests for the Outline Panel and its wiring, following the
// project's convention of not mounting Svelte components in unit tests.

const read = (path: string) => readFile(new URL(path, import.meta.url), 'utf8');

test('Tab bar offers one Outline Panel toggle for both layouts', async () => {
  const source = await read('./TabBar.svelte');
  assert.match(source, /data-testid="outline-toggle"/);
  assert.match(source, /onclick=\{\(\) => layoutStore\.toggleOutline\(\)\}/);
  assert.match(source, /aria-label=\{t\(m\.outline_toggle\)\}/);
});

test('Layout store toggle collapses on desktop and opens the overlay when narrow', async () => {
  const source = await read('../../state/layout.svelte.ts');
  assert.match(source, /toggleOutline\(\) \{\s*if \(state\.responsiveMode === 'narrow'\) \{\s*this\.setOutlineOverlayOpen\(!state\.outlineOverlayOpen\);\s*\} else \{\s*this\.setOutlineCollapsed\(!state\.outlineCollapsed\);/);
  // Leaving the narrow layout closes the overlay but keeps the desktop open state.
  assert.match(source, /state\.narrowDrawerOpen = false;\s*state\.outlineOverlayOpen = false;/);
});

test('App layout shows the panel as a resizable right pane, or a right overlay that closes on selection', async () => {
  const source = await read('./AppLayout.svelte');
  assert.match(source, /\{#if !layoutStore\.outlineCollapsed\}\s*<Resizable\.Handle onDragStart=\{handleOutlineDragStart\} onDrag=\{handleOutlineDrag\} \/>/);
  assert.match(source, /maxSize=\{`\$\{outlineMaxWidth\}px`\}/);
  assert.match(source, /<Sheet\.Content side="right"/);
  assert.match(source, /<OutlinePanel onNavigate=\{\(\) => layoutStore\.setOutlineOverlayOpen\(false\)\} \/>/);
  assert.match(source, /Math\.min\(layoutStore\.outlineWidth, outlineMaxWidth\)/);
});

test('Outline Panel uses Explorer sections with empty states, closes before navigating, and groups History', async () => {
  const source = await read('./OutlinePanel.svelte');
  assert.match(source, /<ExplorerSection\s+class="shrink-0"\s+title=\{t\(m\.outline_title\)\}\s+count=\{outline\.entries\.length\}/);
  assert.match(source, /emptyMessage=\{t\(m\.outline_empty\)\}/);
  assert.match(source, /function selectEntry\(entry: OutlineEntry\) \{\s*onNavigate\?\.\(\);\s*void outlineStore\.select\(entry\);/);
  assert.match(source, /aria-current=\{isCurrent \? 'location' : undefined\}/);
  assert.match(source, /data-testid="outline-history-planned"/);
  assert.match(source, /data-testid="outline-history-archived"/);
  // Planned (active) changes come before archived ones.
  assert.ok(source.indexOf('outline-history-planned') < source.indexOf('outline-history-archived'));
  assert.match(source, /t\(m\.outline_history_empty\)/);
  assert.match(source, /t\(m\.outline_affected_specs_empty\)/);
  // History rows show the change kind, its date, and operation counts.
  assert.match(source, /<TypeIndicator kind=\{change\.isArchived \? 'archived-change' : 'active-change'\}/);
  assert.match(source, /<OutlineOperationCounts counts=\{change\.counts\}/);
});

test('Relation entries open the related tab, and new capabilities scroll to their delta', async () => {
  const source = await read('./OutlinePanel.svelte');
  assert.match(source, /openChangeAtDelta\(change\.name, capability\)/);
  assert.match(source, /if \(!spec\.isNew\) \{\s*openSpecTab\(spec\.capability\);\s*return;\s*\}/);
  assert.match(source, /outlineStore\.findEntry\(spec\.deltaEntryId\)/);
  assert.match(source, /t\(m\.outline_new_capability\)/);
});

test('Spec viewer publishes its outline and History, reloading on change refreshes', async () => {
  const source = await read('../../views/SpecViewer.svelte');
  assert.match(source, /entries: specOutlineEntries\(spec\.specContent\)/);
  assert.match(source, /related: \{ kind: 'spec-history', capability: spec\.name, changes: spec\.relatedChanges \?\? \[\] \}/);
  assert.match(source, /specsRefreshTrigger\.value \+ changesRefreshTrigger\.value/);
});

test('Change viewer publishes the shown file or delta outline, Affected Specs, and honours focusDelta', async () => {
  const source = await read('../../views/ChangeViewer.svelte');
  assert.match(source, /deltaOutlineEntries\(current\.specDeltas, revealDelta\)/);
  assert.match(source, /documentOutlineEntries\(activeFile\.content\)/);
  assert.match(source, /kind: 'affected-specs'/);
  assert.match(source, /headingIdPrefix=\{deltaHeadingIdPrefix\(delta\.capability\)\}/);
  assert.match(source, /<div id=\{deltaElementId\(delta\.capability\)\}/);
  assert.match(source, /const focusDelta = viewerState\?\.focusDelta;/);
  assert.match(source, /revealDelta\(index\)\.then\(\(\) => outlineStore\.scrollTo\(deltaElementId\(focusDelta\.capability\), 'auto'\)\)/);
});

test('Publishing an outline from an effect does not make the effect depend on the outline contents', async () => {
  const source = await read('../../state/outline.svelte.ts');

  assert.match(source, /state\.contents = \{ \.\.\.untrack\(\(\) => state\.contents\), \[tabId\]: content \};/);
});

test('Main viewer hands its scroll container to the outline store', async () => {
  const source = await read('./MainViewer.svelte');
  assert.match(source, /return outlineStore\.attachScrollRoot\(scrollRoot\);/);
  assert.match(source, /bind:this=\{scrollRoot\}/);
});

test('Dashboard publishes Project Status, whose rows open the place to act', async () => {
  const dashboard = await read('../../views/Dashboard.svelte');
  assert.match(dashboard, /related: \{ kind: 'project-status' \}/);
  const sections = await read('../project-setup/PlanningContextSections.svelte');
  assert.match(sections, /<SurfaceCard id=\{planningSubsectionId\('aiContext'\)\}/);
  // Planning context subsections moved to Project Setup's outline.
  assert.doesNotMatch(dashboard, /planningSubsections/);

  const panel = await read('./OutlinePanel.svelte');
  assert.match(panel, /\{:else if related\.kind === 'project-status'\}\s*<ProjectStatusSection \{onNavigate\} \/>/);
  assert.doesNotMatch(panel, /outline-projects|selectProject/);

  const status = await read('./ProjectStatusSection.svelte');
  // Validation already has its own Dashboard card.
  assert.doesNotMatch(status, /validationStore/);
  // WebUI and CLI versions are machine-wide, so they stay out of the project's section.
  assert.doesNotMatch(status, /versionStatusStore\.snapshot\.tools|project_status_versions/);
  assert.match(status, /deriveSkillsStatus\(projectVersionStatusStore\.snapshot, activePath\)/);
  assert.match(status, /commandPreferencesStore\.availability/);
  assert.match(status, /resolveStoreRelationship\(/);
  // Skills and tools rows open Project Setup's Skills & Tools, not Settings.
  assert.match(status, /data-testid="project-status-skills" onclick=\{\(\) => openProjectSetupAt\(PROJECT_SETUP_OUTLINE_IDS\.skillsAndTools\)\}/);
  assert.match(status, /data-testid="project-status-tools" onclick=\{\(\) => openProjectSetupAt\(PROJECT_SETUP_OUTLINE_IDS\.skillsAndTools\)\}/);
  assert.match(status, /function openProjectSetupAt\(section: string\) \{\s*onNavigate\?\.\(\);\s*tabStore\.openProjectSetup\(\{ initialSection: section \}\);/);
  assert.doesNotMatch(status, /openSettings/);
  // The Store row appears only with a relationship, and unknown states stay visible.
  assert.match(status, /\{#if store\}/);
  assert.match(status, /t\(m\.project_status_unknown\)/);
});

test('Dashboard shows Git between the outline and Project Setup, polling only while open', async () => {
  const panel = await read('./OutlinePanel.svelte');
  assert.match(panel, /let showGit = \$derived\(related\?\.kind === 'project-status'\);/);
  assert.match(panel, /\{#if git && git\.kind !== 'none'\}/);
  assert.match(panel, /\{#if gitOpen\}\s*<GitSection \{git\} \{onNavigate\} \/>/);
  const order = ['outline-entries', 'data-testid="outline-git"', 'outline-related'].map((id) => panel.indexOf(id));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.match(panel, /\{repository\.branch \?\? repository\.head\}/);

  const section = await read('./GitSection.svelte');
  assert.match(section, /onMount\(\(\) => gitStatusStore\.watch\(\)\)/);
  assert.match(section, /t\(m\.git_unavailable\)/);
  assert.match(section, /t\(m\.git_clean\)/);
  assert.match(section, /\{#if commit\.unpushed\}/);
  // Files open like any local file, except deleted ones.
  assert.match(section, /\{#if file\.kind === 'deleted'\}\s*<div/);
  assert.match(section, /openLocalFile\(gitFilePath\(root, path\)\)/);
  // A long file list shrinks to the panel's height instead of scrolling the panel.
  assert.match(section, /<ul class="min-h-0 overflow-y-auto py-1" data-testid="git-files">/);
  assert.match(panel, /flex min-h-0 flex-1 flex-col divide-y divide-border\/70 overflow-y-auto/);
  assert.match(panel, /class=\{gitShrinks \? 'flex min-h-\[22\.5rem\] flex-col' : 'shrink-0'\}/);
});

test('the band pieces match the tab bar height: its 48px row plus the 1px border', async () => {
  const tabBar = await read('./TabBar.svelte');
  assert.match(tabBar, /<div class="flex border-b border-border bg-card">/);
  assert.match(tabBar, /<div class="flex min-w-full h-12 items-end pl-2" role="tablist">/);

  assert.match(await read('./OutlinePanel.svelte'), /<div class="flex h-\[49px\] shrink-0 items-center gap-2 border-b border-border bg-card px-3">/);
  assert.match(await read('./ActivityBar.svelte'), /'flex h-\[49px\] shrink-0 items-center justify-center border-b border-border bg-card'/);
  assert.match(await read('./ExplorerPane.svelte'), /class="group flex h-\[49px\] w-full shrink-0 items-center gap-2 border-b border-border bg-card/);
});

test('Git header opens the project folder in the editor only when an editor is set', async () => {
  const outlinePanel = await read('./OutlinePanel.svelte');
  assert.match(outlinePanel, /activeProjectPath && localFileAction\(uiPreferencesStore\) === 'editor'/);
  assert.match(outlinePanel, /data-testid="outline-git-open-project"/);
  assert.match(outlinePanel, /onclick=\{\(\) => openLocalFolder\(root\)\}/);
});

test('Project Setup publishes its own outline with no related section, under its own header icon', async () => {
  const view = await read('../../views/ProjectSetup.svelte');
  assert.match(view, /outlineStore\.publish\(projectSetupTabId, \{\s*entries: projectSetupOutlineEntries\(\{/);
  assert.doesNotMatch(view, /related:/);
  // A requested section is scrolled to once per request key, waiting for late sections.
  assert.match(view, /if \(!requestKey\) return;/);
  assert.match(view, /outlineStore\.scrollTo\(section, 'auto'\)/);
  assert.match(view, /tabStore\.setViewerState\(projectSetupTabId, \{ initialSection: section \}\)/);

  const panel = await read('./OutlinePanel.svelte');
  assert.match(panel, /activeTab\.type === 'project-setup'\s*\? FolderCog\s*: activeTab\.type === 'timeline'\s*\? ChartGantt\s*: LayoutDashboard/);
});

test('The Project Setup section Store row opens Project Setup at its Store section', async () => {
  const status = await read('./ProjectStatusSection.svelte');
  assert.match(status, /<button type="button" class=\{rowClass\} data-testid="project-status-store" onclick=\{\(\) => openProjectSetupAt\(PROJECT_SETUP_OUTLINE_IDS\.store\)\}>/);
  const view = await read('../../views/ProjectSetup.svelte');
  assert.match(view, /<StoreGuide /);
  const guide = await read('../project-setup/StoreGuide.svelte');
  assert.match(guide, /<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.store\}/);
});

test('the Git section lists worktrees between the commits and the uncommitted files, only with more than one', async () => {
  const section = await read('./GitSection.svelte');
  assert.match(section, /const worktrees = \$derived\(repository\?\.worktrees \?\? \[\]\);/);
  assert.match(section, /\{#if worktrees\.length > 1\}[\s\S]*t\(m\.git_worktrees\)[\s\S]*\{worktrees\.length\}/);
  const order = ['data-testid="git-commits"', 'data-testid="git-worktrees"', 't(m.git_uncommitted)'].map((id) => section.lastIndexOf(id));
  assert.ok(order.every((index) => index > 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  // The list never pushes the uncommitted files out of the panel.
  assert.match(section, /<ul class="max-h-40 shrink-0 overflow-y-auto border-b border-border\/50 py-1" data-testid="git-worktrees">/);

  const row = section.slice(section.indexOf('{#snippet worktreeRow('), section.indexOf('{/snippet}', section.indexOf('{#snippet worktreeRow(')));
  assert.match(row, /title=\{worktree\.path\}/);
  assert.match(row, /\{worktree\.branch \?\? t\(m\.git_worktree_detached, \{ head: worktree\.head \?\? '\?' \}\)\}/);
  assert.match(row, /\{folderName\(worktree\.path\)\}/);
  assert.match(row, /\{#if worktree\.current\}[\s\S]*t\(m\.git_worktree_current\)/);
  assert.match(row, /\{#if worktree\.locked\}[\s\S]*t\(m\.git_worktree_locked\)/);
  assert.match(row, /\{#if worktree\.prunable\}[\s\S]*t\(m\.git_worktree_prunable\)/);
  // The Store checkout line appears only when the server attached one.
  assert.match(row, /\{#if store\}[\s\S]*store\.state === 'bound'[\s\S]*git_worktree_store_bound[\s\S]*store\.state === 'unbound'[\s\S]*git_worktree_store_unbound[\s\S]*git_worktree_store_invalid, \{ reason: t\(STORE_INVALID_REASONS\[store\.reason\]\) \}/);
  // No action changes a worktree.
  assert.doesNotMatch(row, /<button|onclick/);

  const placeholders: Record<string, string[]> = { git_worktree_detached: ['head'], git_worktree_store_invalid: ['reason'] };
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of Object.keys(catalog).filter((key) => key.startsWith('git_worktree'))) {
      const found = [...catalog[key].matchAll(/\{([^}]*)\}/g)].map((match) => match[1]);
      assert.deepEqual(found, placeholders[key] ?? [], `${locale} ${key} braces`);
    }
    assert.equal(Object.keys(catalog).filter((key) => key.startsWith('git_worktree')).length, 12, `${locale} has every worktree message`);
  }
});
