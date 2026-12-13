import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderMarkdown, deltaHeadingIdPrefix } from './markdown';
import { affectedSpecEntries, deltaElementId, deltaOutlineEntries, documentOutlineEntries, specOutlineEntries } from './outlineEntries';
import type { SpecDelta } from './types/api';

const SPEC = `# explorer-pane Specification

## Purpose
Text.

## Requirements

### Requirement: Show sections
Text.

#### Scenario: Basic
- **WHEN** x
- **THEN** y

### Requirement: Sort items
Text.
`;

test('specOutlineEntries lists Purpose, Requirements and requirement names, not the title or scenarios', () => {
  const entries = specOutlineEntries(SPEC);
  assert.deepEqual(entries.map((entry) => [entry.label, entry.level]), [
    ['Purpose', 1],
    ['Requirements', 1],
    ['Show sections', 2],
    ['Sort items', 2],
  ]);
  const html = renderMarkdown(SPEC);
  for (const entry of entries) {
    assert.ok(html.includes(`id="${entry.id}"`), entry.id);
  }
});

test('documentOutlineEntries keeps headings down to level three', () => {
  const entries = documentOutlineEntries('# Design\n\n## Context\n\n### Detail\n\n#### Too deep\n');
  assert.deepEqual(entries.map((entry) => [entry.label, entry.level]), [
    ['Design', 1],
    ['Context', 2],
    ['Detail', 3],
  ]);
});

function delta(capability: string, content: string, types: Array<'added' | 'modified' | 'removed' | 'renamed'> = []): SpecDelta {
  return {
    capability,
    content,
    operations: types.map((type) => ({ type, name: 'x', content: '', startLine: 1, endLine: 1 })),
  } as SpecDelta;
}

test('deltaOutlineEntries groups same-named requirements under their own capability', () => {
  const content = '## ADDED Requirements\n\n### Requirement: Shared\nText.\n';
  const revealed: number[] = [];
  const entries = deltaOutlineEntries([delta('search', content), delta('explorer-pane', content)], (index) => {
    revealed.push(index);
  });

  assert.deepEqual(entries.map((entry) => [entry.label, entry.level]), [
    ['search', 1],
    ['Shared', 2],
    ['explorer-pane', 1],
    ['Shared', 2],
  ]);
  assert.equal(entries[0].id, deltaElementId('search'));
  assert.notEqual(entries[1].id, entries[3].id);
  assert.ok(renderMarkdown(content, { headingIdPrefix: deltaHeadingIdPrefix('explorer-pane') }).includes(`id="${entries[3].id}"`));

  void entries[3].reveal?.();
  assert.deepEqual(revealed, [1]);
});

test('affectedSpecEntries sorts by path, counts operations and marks new capabilities', () => {
  const entries = affectedSpecEntries(
    [delta('search', '', ['added', 'added', 'modified']), delta('explorer-pane', '', ['removed']), delta('brand-new', '', ['added'])],
    new Set(['search', 'explorer-pane']),
  );
  assert.deepEqual(entries.map((entry) => [entry.capability, entry.counts, entry.isNew]), [
    ['brand-new', { added: 1 }, true],
    ['explorer-pane', { removed: 1 }, false],
    ['search', { added: 2, modified: 1 }, false],
  ]);
  assert.deepEqual(affectedSpecEntries([], new Set()), []);
});

test('dashboardOutlineEntries lists cards in display order, skipping absent ones', async () => {
  const { dashboardOutlineEntries, DASHBOARD_OUTLINE_IDS } = await import('./outlineEntries');
  assert.deepEqual(
    dashboardOutlineEntries({ hasRecentActivity: true }).map((entry) => entry.id),
    [DASHBOARD_OUTLINE_IDS.activeChanges, DASHBOARD_OUTLINE_IDS.recentActivity],
  );
  assert.deepEqual(
    dashboardOutlineEntries({ hasRecentActivity: false }).map((entry) => entry.id),
    [DASHBOARD_OUTLINE_IDS.activeChanges],
  );
});

test('dashboardOutlineEntries lists no planning context entry or subsection', async () => {
  const { dashboardOutlineEntries, planningSubsectionId, PLANNING_SUBSECTIONS, PROJECT_SETUP_OUTLINE_IDS } = await import('./outlineEntries');
  const ids = dashboardOutlineEntries({ hasRecentActivity: true }).map((entry) => entry.id);
  assert.ok(!ids.includes(PROJECT_SETUP_OUTLINE_IDS.planningContext));
  assert.ok(!ids.includes('project-documentation'));
  for (const subsection of PLANNING_SUBSECTIONS) {
    assert.ok(!ids.includes(planningSubsectionId(subsection)));
  }
  assert.equal(planningSubsectionId('lifecycleActions'), 'planning-lifecycle-actions');
});

test('projectSetupOutlineEntries lists the Store, the planning context with its parts, then one entry per config item card', async () => {
  const { projectSetupOutlineEntries, planningSubsectionId, PROJECT_SETUP_OUTLINE_IDS } = await import('./outlineEntries');
  const entries = projectSetupOutlineEntries({
    hasStore: true,
    hasPlanningContext: true,
    // Order given here must not matter; display order is fixed.
    planningSubsections: ['lifecycleActions', 'workflowSchema', 'legacyProjectDoc', 'aiContext', 'presets', 'artifactRules'],
  });
  assert.deepEqual(entries.map((entry) => [entry.id, entry.level]), [
    [PROJECT_SETUP_OUTLINE_IDS.store, 1],
    [PROJECT_SETUP_OUTLINE_IDS.planningContext, 1],
    [planningSubsectionId('legacyProjectDoc'), 2],
    // Each config item is a card of its own, so a top-level entry; presets feed the rest, so they come first.
    [planningSubsectionId('presets'), 1],
    [planningSubsectionId('aiContext'), 1],
    [planningSubsectionId('artifactRules'), 1],
    [planningSubsectionId('workflowSchema'), 1],
    [planningSubsectionId('lifecycleActions'), 1],
  ]);
  assert.ok(!entries.some((entry) => entry.id === planningSubsectionId('parseErrors')));

  assert.deepEqual(
    projectSetupOutlineEntries({ hasStore: false, hasPlanningContext: false }),
    [],
  );
  assert.deepEqual(
    projectSetupOutlineEntries({ hasStore: false, hasPlanningContext: true }).map((entry) => entry.id),
    [PROJECT_SETUP_OUTLINE_IDS.planningContext],
  );
});

test('projectSetupOutlineEntries follows the setup flow: Skills & Tools, Store, planning context', async () => {
  const { projectSetupOutlineEntries, PROJECT_SETUP_OUTLINE_IDS } = await import('./outlineEntries');
  assert.deepEqual(
    projectSetupOutlineEntries({ hasSkillsAndTools: true, hasStore: true, hasPlanningContext: true }).map((entry) => entry.id),
    [PROJECT_SETUP_OUTLINE_IDS.skillsAndTools, PROJECT_SETUP_OUTLINE_IDS.store, PROJECT_SETUP_OUTLINE_IDS.planningContext],
  );
});
