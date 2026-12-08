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
  assert.match(source, /<ExplorerSection\s+title=\{t\(m\.outline_title\)\}\s+count=\{outline\.entries\.length\}/);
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

test('Main viewer hands its scroll container to the outline store', async () => {
  const source = await read('./MainViewer.svelte');
  assert.match(source, /return outlineStore\.attachScrollRoot\(scrollRoot\);/);
  assert.match(source, /bind:this=\{scrollRoot\}/);
});

test('Dashboard publishes Projects, and choosing one switches immediately unless it is active', async () => {
  const dashboard = await read('../../views/Dashboard.svelte');
  assert.match(dashboard, /related: \{ kind: 'projects', projects: projectListEntries\(projectStore\.projects, projectStore\.activeProjectId\) \}/);
  assert.match(dashboard, /<section id=\{planningSubsectionId\('aiContext'\)\}/);
  assert.match(dashboard, /planningSubsections: shownPlanningSubsections/);

  const panel = await read('./OutlinePanel.svelte');
  assert.match(panel, /data-testid="outline-projects"/);
  assert.match(panel, /if \(project\.isActive \|\| switchingProjectId \|\| projectStore\.loading\) \{\s*return;\s*\}/);
  assert.match(panel, /await projectStore\.bindProject\(project\.id\);/);
  assert.match(panel, /t\(m\.outline_project_active\)/);
});
