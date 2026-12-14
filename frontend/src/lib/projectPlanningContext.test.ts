import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  countLifecycleActions,
  getLifecycleSectionState,
  getOperationGuidance,
  getPresetLinks,
  getPresetProblems,
  splitPresetContext,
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
    { kind: 'list', target, hooks, presets: [] },
  );
});

const runTests = { id: 'run-tests', mode: 'auto' as const, title: 'Run tests', instructions: 'Run npm test.' };
const notify = { id: 'notify', mode: 'suggest' as const, title: 'Notify', instructions: 'Tell.' };

test('getLifecycleSectionState lists preset actions after the project\'s', () => {
  const target = { path: '/repo/openspec/config.yaml', line: 9 };
  const result = {
    status: 'ok' as const,
    configPath: target.path,
    line: 9,
    hooks: [],
    presets: [
      { name: 'strict-tdd', hooks: [{ hook: 'change.apply.completed', actions: [runTests] }, { hook: 'change.archive.before', actions: [] }] },
      { name: 'broken', error: { issues: ['Bad action.'], fix: 'Fix it.' } },
      { name: 'quiet', hooks: [{ hook: 'change.apply.before', actions: [] }] },
    ],
  };

  // Preset actions alone make the list non-empty.
  assert.deepEqual(getLifecycleSectionState(result), {
    kind: 'list',
    target,
    hooks: [],
    presets: [{ name: 'strict-tdd', hooks: [{ hook: 'change.apply.completed', actions: [runTests] }] }],
  });
  // Only a failed preset and no actions anywhere: nothing to list.
  assert.deepEqual(getLifecycleSectionState({ ...result, presets: [result.presets[1]] }), { kind: 'empty', target });
});

test('getLifecycleSectionState reports a preset lookup failure as its own kind', () => {
  const target = { path: '/repo/openspec/config.yaml', line: 2 };
  assert.deepEqual(
    getLifecycleSectionState({ status: 'preset-error', configPath: target.path, line: 2, issues: ['Missing collection.'], fix: 'Clone it.' }),
    { kind: 'preset-error', target, issues: ['Missing collection.'], fix: 'Clone it.' },
  );
});

test('countLifecycleActions counts each source\'s distinct actions, or null when unknown', () => {
  const target = { path: '/repo/openspec/config.yaml', line: 1 };
  assert.equal(countLifecycleActions({ kind: 'hidden' }), null);
  assert.equal(countLifecycleActions({ kind: 'invalid', target, issues: [] }), null);
  assert.equal(countLifecycleActions({ kind: 'preset-error', target, issues: [], fix: null }), null);
  assert.equal(countLifecycleActions({ kind: 'empty', target }), 0);
  assert.equal(
    countLifecycleActions({
      kind: 'list',
      target,
      hooks: [
        { hook: 'change.apply.before', actions: [notify] },
        { hook: 'change.archive.completed', actions: [{ ...notify, mode: 'auto' }] },
      ],
      // Same id as the project's action, but a different action.
      presets: [{ name: 'strict-tdd', hooks: [{ hook: 'change.apply.completed', actions: [runTests, { ...notify, mode: 'auto' }] }] }],
    }),
    3,
  );
});

test('getPresetProblems reads a failed lookup and per-preset errors', () => {
  assert.deepEqual(getPresetProblems(null), []);
  assert.deepEqual(getPresetProblems({ status: 'unavailable' }), []);
  assert.deepEqual(getPresetProblems({ status: 'invalid', configPath: '/c', line: 1, issues: ['x'] }), []);
  assert.deepEqual(
    getPresetProblems({ status: 'preset-error', configPath: '/c', line: 2, issues: ['Missing collection.'], fix: 'Clone it.' }),
    [{ name: null, issues: ['Missing collection.'], fix: 'Clone it.' }],
  );
  assert.deepEqual(
    getPresetProblems({
      status: 'ok',
      configPath: '/c',
      line: 1,
      hooks: [],
      presets: [
        { name: 'strict-tdd', hooks: [] },
        { name: 'broken', error: { issues: ['Bad action.'], fix: null } },
      ],
    }),
    [{ name: 'broken', issues: ['Bad action.'], fix: null }],
  );
  // A CLI before 2.4.0 sends no presets.
  assert.deepEqual(getPresetProblems({ status: 'ok', configPath: '/c', line: 1, hooks: [] }), []);
});

test('getPresetLinks reads the links of a parsed config only', () => {
  const link = { kind: 'path' as const, path: '../presets', use: ['lightweight'] };
  const parsed = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: '',
    artifactRules: [],
    workflowSchema: '',
  };
  assert.deepEqual(getPresetLinks({ ...parsed, presetLinks: [link] }), [link]);
  assert.deepEqual(getPresetLinks(parsed), []);
  assert.deepEqual(getPresetLinks(null), []);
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

  assert.deepEqual(getShownPlanningSubsections(parsed, { kind: 'hidden' }, false), ['presets', 'aiContext', 'artifactRules', 'operationGuidance', 'workflowSchema']);
  assert.deepEqual(
    getShownPlanningSubsections(parsed, { kind: 'empty', target }, true),
    ['presets', 'aiContext', 'artifactRules', 'operationGuidance', 'workflowSchema', 'lifecycleActions', 'legacyProjectDoc'],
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

test('splitPresetContext finds the default preset\'s part of the merged context', () => {
  // Shapes recorded from `openspec instructions create --json` (OpenSpec 2.4.0).
  assert.equal(splitPresetContext('Use TDD.\n\nProject own context.', 'Project own context.'), 'Use TDD.');
  assert.equal(splitPresetContext('Use TDD.', ''), 'Use TDD.');
  // No preset context: the merged text is the project's own, or empty.
  assert.equal(splitPresetContext('Only mine.', 'Only mine.'), '');
  assert.equal(splitPresetContext('', 'Only mine.'), '');
  // Trailing newlines from a YAML block scalar do not matter.
  assert.equal(splitPresetContext('Use TDD.\n\nMine.', 'Mine.\n'), 'Use TDD.');
  // A shape the WebUI does not know shows no split.
  assert.equal(splitPresetContext('Mine.\n\nUse TDD.', 'Mine.'), '');
});

test('getOperationGuidance reads a parsed config and defaults to none', () => {
  const guidance = [{ operation: 'apply' as const, guidance: ['Run the linter before marking a task complete'] }];
  const parsed = {
    source: { path: '/tmp/config.yaml', type: 'config' as const },
    status: 'parsed' as const,
    aiContext: '',
    artifactRules: [],
    workflowSchema: '',
  };
  assert.deepEqual(getOperationGuidance({ ...parsed, operationGuidance: guidance }), guidance);
  // An older server answer has no operationGuidance field.
  assert.deepEqual(getOperationGuidance(parsed), []);
  assert.deepEqual(getOperationGuidance(null), []);
});
