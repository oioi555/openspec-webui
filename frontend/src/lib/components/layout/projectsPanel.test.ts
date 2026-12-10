import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const panelUrl = new URL('../shared/explorer-section/projects-explorer-section.svelte', import.meta.url);
const explorerPaneUrl = new URL('./ExplorerPane.svelte', import.meta.url);

test('Projects panel has a fixed header with title, count, Name-default sort, and an add action', async () => {
  const source = await readFile(panelUrl, 'utf8');

  assert.match(source, /let sortMode = \$derived\(sortPreferencesStore\.get\('projects'\)\);/);
  assert.match(source, /<div class="shrink-0 border-b border-border bg-card px-3 py-3">/);
  assert.match(source, /t\(m\.projects_panel_title\)/);
  assert.match(source, /\{rows\.length\}/);
  assert.match(source, /<ExplorerSortControl/);
  assert.match(source, /data-testid="projects-add"[\s\S]*onclick=\{openAddProject\}/);
  assert.match(source, /layoutStore\.openOverlay\('add-project'\)/);
});

test('Projects panel builds rows from the unified list, live summaries, and version status', async () => {
  const source = await readFile(panelUrl, 'utf8');

  assert.match(source, /mergeUnifiedProjectList\(projectStore\.projects, storeDiscoveryStore\.stores\)/);
  assert.match(source, /indexProjectSummaries\(projectSummariesStore\.summaries\)/);
  assert.match(source, /versionStatus: projectVersionStatusStore\.snapshot\?\.projects \?\? \[\]/);
  assert.match(source, /sortProjectPanelRows\(/);
  // Every progress state renders something.
  for (const kind of ['active', 'idle', 'unavailable', 'pending']) {
    assert.match(source, new RegExp(`row\\.progress\\.kind === '${kind}'`));
  }
  assert.match(source, /<Progress value=\{row\.progress\.percentage\} \/>/);
  assert.match(source, /data-testid="projects-update-mark"/);
  assert.match(source, /data-testid="projects-skills-scope"/);
});

test('Projects panel rows align left and keep the update mark at the right edge', async () => {
  const source = await readFile(panelUrl, 'utf8');

  assert.doesNotMatch(source, /\bpl-8\b/);
  assert.match(source, /<Badge variant="success"[\s\S]*?\{FIXED_LABELS\.common\.active\}/);
  assert.ok(source.indexOf('FIXED_LABELS.common.active') < source.indexOf('data-testid="projects-update-mark"'));
});

test('Projects panel switches in one step and adds Store-only rows first', async () => {
  const source = await readFile(panelUrl, 'utf8');

  assert.match(source, /if \(row\.isActive \|\| switchingKey !== null \|\| projectStore\.loading\) \{\s*return;/);
  assert.match(source, /await projectStore\.addProject\(row\.canonicalRoot\);/);
  assert.match(source, /await projectStore\.bindProject\(row\.projectId\);/);
  // The narrow drawer closes after a switch; the wide panel stays open.
  assert.match(source, /bindProject\(row\.projectId\);\s*\}\s*onItemSelected\(\);/);
  assert.match(source, /aria-current=\{row\.isActive \? 'true' : undefined\}/);
});

test('Projects panel removes only registered projects, after an inline confirmation', async () => {
  const source = await readFile(panelUrl, 'utf8');

  assert.match(source, /\{#if row\.removable\}\s*<ItemContextMenu items=\{menuItemsFor\(row\)\}>/);
  assert.match(source, /label: t\(m\.projects_panel_remove\)/);
  assert.match(source, /data-testid="projects-remove-confirm"/);
  assert.match(source, /t\(m\.projects_panel_remove_confirm, \{ name: row\.label \}\)/);
  assert.match(source, /await projectStore\.removeProject\(row\.projectId\);/);
});

test('Projects panel shows the explanation, Store links, and the discovery notice below the list', async () => {
  const source = await readFile(panelUrl, 'utf8');
  const guidance = source.slice(source.indexOf('data-testid="projects-guidance"'));

  assert.ok(source.indexOf('data-testid="projects-list"') < source.indexOf('data-testid="projects-guidance"'));
  assert.match(guidance, /t\(m\.projects_panel_guide\)/);
  assert.match(guidance, /href=\{OPENSPEC_STORES_GUIDE_URL\}/);
  assert.match(guidance, /href=\{OPENSPEC_STORE_CLI_REFERENCE_URL\}/);
  assert.match(guidance, /storeDiscoveryStore\.status === 'unavailable'/);
  assert.match(source, /storeDiscoveryStore\.refresh\(\);\s*void projectSummariesStore\.refresh\(\);/);
});

test('Explorer Pane renders the Projects panel for the projects preset', async () => {
  const source = await readFile(explorerPaneUrl, 'utf8');

  assert.match(source, /\{#if layoutStore\.activityPreset === 'projects'\}\s*<ProjectsExplorerSection \{onItemSelected\} \/>/);
});

test('Explorer Pane is headed by the current project instead of a footer', async () => {
  const source = await readFile(explorerPaneUrl, 'utf8');
  const header = source.slice(source.indexOf('data-testid="current-project-header"') - 400, source.indexOf('</button>'));

  // Same height and look as the tab bar, so it joins the Activity Bar's top cell.
  assert.match(header, /class="group flex h-\[49px\] w-full shrink-0 items-center gap-2 border-b border-border bg-card px-3/);
  assert.match(header, /onclick=\{openProjectsPanel\}/);
  assert.match(source, /function openProjectsPanel\(\) \{\s*layoutStore\.setActivityPreset\('projects'\);/);
  assert.match(header, /\{projectName\}/);
  assert.match(source, /let taskProgress = \$derived\(stats\.value\?\.overallTaskProgress \?\? null\);/);
  assert.match(header, /<Progress value=\{taskProgress\.percentage\} \/>/);

  // The header comes before every panel, and the old footer card is gone.
  assert.ok(source.indexOf('data-testid="current-project-header"') < source.indexOf("{#if layoutStore.activityPreset === 'projects'}"));
  assert.doesNotMatch(source, /border-t border-border px-3 py-2/);
  assert.doesNotMatch(source, /InteractiveCard/);
  assert.doesNotMatch(source, /openProjectSelector/);
});
