import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  getLifecycleSectionState,
  getPlanningConfigTarget,
  getPlanningContextNotice,
  getPlanningContextDisplayState,
  getShownPlanningSubsections,
  isInvalidPlanningContext,
  isParsedPlanningContext,
} from './projectPlanningContext';
import { FIXED_LABELS } from './uiText';

test('getPlanningContextNotice returns warning for migration-needed state', () => {
  assert.deepEqual(
    getPlanningContextNotice({
      migrationState: 'migration-needed',
      planningContext: {
        source: { path: '/tmp/config.yaml', type: 'config' },
        status: 'parsed',
        aiContext: '',
        artifactRules: [],
        workflowSchema: '',
      },
    }),
    {
    variant: 'warning',
    title: FIXED_LABELS.dashboard.migrationNeeded,
    }
  );
});

test('getPlanningContextNotice returns info for legacy-present state', () => {
  assert.deepEqual(
    getPlanningContextNotice({
      migrationState: 'legacy-present',
      planningContext: {
        source: { path: '/tmp/config.yaml', type: 'config' },
        status: 'parsed',
        aiContext: 'ctx',
        artifactRules: [],
        workflowSchema: 'default',
      },
    }),
    {
    variant: 'info',
    title: FIXED_LABELS.dashboard.legacyDetected,
    }
  );
});

test('getPlanningContextNotice returns null variant for config-only state', () => {
  assert.deepEqual(
    getPlanningContextNotice({
      migrationState: 'config-only',
      planningContext: {
        source: { path: '/tmp/config.yaml', type: 'config' },
        status: 'parsed',
        aiContext: 'ctx',
        artifactRules: [],
        workflowSchema: 'default',
      },
    }),
    {
    variant: null,
    title: '',
    }
  );
});

test('getPlanningContextNotice returns error for invalid planning context', () => {
  assert.deepEqual(
    getPlanningContextNotice({
      migrationState: 'config-only',
      planningContext: {
        source: { path: '/tmp/config.yaml', type: 'config' },
        status: 'invalid',
        rawConfig: 'context: broken',
        parseErrors: ['Unexpected scalar'],
      },
    }),
    {
      variant: 'error',
      title: FIXED_LABELS.dashboard.invalidConfig,
    }
  );
});

test('planning context type guards discriminate parsed and invalid states', () => {
  const parsed = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: 'ctx',
    artifactRules: [],
    workflowSchema: 'default',
  };
  const invalid = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'invalid' as const,
    rawConfig: 'context: broken',
    parseErrors: ['Unexpected scalar'],
  };

  assert.equal(isParsedPlanningContext(parsed), true);
  assert.equal(isInvalidPlanningContext(parsed), false);
  assert.equal(isParsedPlanningContext(invalid), false);
  assert.equal(isInvalidPlanningContext(invalid), true);
});

test('getPlanningContextDisplayState returns invalid fallback payload for malformed config', () => {
  const state = getPlanningContextDisplayState({
    migrationState: 'config-only',
    planningContext: {
      source: { path: '/tmp/config.yaml', type: 'config' },
      status: 'invalid',
      rawConfig: 'context: "Broken "quote" content"\n',
      parseErrors: ['Unexpected scalar at node end at line 1, column 19'],
    },
  });

  assert.equal(state.kind, 'invalid');
  assert.equal(state.notice.variant, 'error');
  assert.equal(state.sourcePath, '/tmp/config.yaml');
  assert.equal(state.rawConfig, 'context: "Broken "quote" content"\n');
  assert.deepEqual(state.parseErrors, ['Unexpected scalar at node end at line 1, column 19']);
});

test('getPlanningConfigTarget points at the section key line, falling back to line 1', () => {
  const parsed = {
    source: { path: '/repo/openspec/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: 'ctx',
    artifactRules: [],
    workflowSchema: '',
    keyLines: { context: 3, rules: 12 },
  };
  assert.deepEqual(getPlanningConfigTarget(parsed, 'rules'), { path: '/repo/openspec/config.yaml', line: 12 });
  assert.deepEqual(getPlanningConfigTarget(parsed, 'schema'), { path: '/repo/openspec/config.yaml', line: 1 });
  assert.deepEqual(getPlanningConfigTarget({ ...parsed, keyLines: undefined }, 'context'), { path: '/repo/openspec/config.yaml', line: 1 });
  assert.equal(getPlanningConfigTarget(null, 'context'), null);
});

test('getPlanningConfigTarget opens an invalid config at the first parse error', () => {
  const invalid = {
    source: { path: '/repo/openspec/config.yaml', type: 'config' as const },
    status: 'invalid' as const,
    rawConfig: 'x',
    parseErrors: ['bad'],
    firstErrorLine: 7,
  };
  assert.deepEqual(getPlanningConfigTarget(invalid, null), { path: '/repo/openspec/config.yaml', line: 7 });
  assert.deepEqual(getPlanningConfigTarget({ ...invalid, firstErrorLine: null }, null), { path: '/repo/openspec/config.yaml', line: 1 });
});

test('getLifecycleSectionState covers hidden, empty, invalid, and list states', () => {
  const target = { path: '/repo/openspec/config.yaml', line: 9 };
  assert.deepEqual(getLifecycleSectionState(null), { kind: 'hidden' });
  assert.deepEqual(getLifecycleSectionState({ status: 'unavailable' }), { kind: 'hidden' });
  assert.deepEqual(
    getLifecycleSectionState({ status: 'ok', configPath: target.path, line: 9, hooks: [] }),
    { kind: 'empty', target },
  );
  assert.deepEqual(
    getLifecycleSectionState({ status: 'invalid', configPath: target.path, line: 9, issues: ['Unknown hook.'] }),
    { kind: 'invalid', target, issues: ['Unknown hook.'] },
  );
  const hooks = [
    { hook: 'change.apply.before', actions: [{ id: 'notify', mode: 'suggest' as const, title: 'Notify', instructions: 'Tell.' }] },
    { hook: 'change.archive.completed', actions: [{ id: 'notify', mode: 'auto' as const, title: 'Notify', instructions: 'Tell.' }] },
  ];
  assert.deepEqual(
    getLifecycleSectionState({ status: 'ok', configPath: target.path, line: 9, hooks }),
    { kind: 'list', target, hooks },
  );
});

test('getShownPlanningSubsections follows the branches the sections render', () => {
  const parsed = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: '',
    artifactRules: [],
    workflowSchema: '',
  };
  const invalid = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'invalid' as const,
    rawConfig: 'context: broken',
    parseErrors: ['Unexpected scalar'],
  };
  const target = { path: '/tmp/config.yaml', line: 1 };

  assert.deepEqual(getShownPlanningSubsections(parsed, { kind: 'hidden' }, false), ['aiContext', 'artifactRules', 'workflowSchema']);
  assert.deepEqual(
    getShownPlanningSubsections(parsed, { kind: 'empty', target }, true),
    ['aiContext', 'artifactRules', 'workflowSchema', 'lifecycleActions', 'legacyProjectDoc'],
  );
  assert.deepEqual(getShownPlanningSubsections(invalid, { kind: 'empty', target }, false), ['parseErrors', 'rawConfig']);
  assert.deepEqual(getShownPlanningSubsections(null, { kind: 'hidden' }, false), []);
});

test('getShownPlanningSubsections leaves a pointer project with its lifecycle actions and legacy project.md only', () => {
  const parsed = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: '',
    artifactRules: [],
    workflowSchema: '',
  };
  const target = { path: '/tmp/config.yaml', line: 1 };
  assert.deepEqual(getShownPlanningSubsections(parsed, { kind: 'empty', target }, true, true), ['lifecycleActions', 'legacyProjectDoc']);
  assert.deepEqual(getShownPlanningSubsections(parsed, { kind: 'hidden' }, false, true), []);
});
