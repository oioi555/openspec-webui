import assert from 'node:assert/strict';
import { test } from 'node:test';

import { planningSubsectionId } from './outlineEntries';
import { getProjectSetupNotices, getProjectSetupSummary } from './projectSetupSummaryCore';
import type { LifecycleSectionState } from './projectPlanningContext';
import type { Project } from './types/api';

const target = { path: '/p/openspec/config.yaml', line: 3 };

function parsed(workflowSchema: string): Project['planningContext'] {
  return {
    source: { path: '/p/openspec/config.yaml', type: 'config' },
    status: 'parsed',
    aiContext: '',
    artifactRules: [],
    workflowSchema,
  };
}

const invalid: Project['planningContext'] = {
  source: { path: '/p/openspec/config.yaml', type: 'config' },
  status: 'invalid',
  rawConfig: 'schema: [',
  parseErrors: ['Unexpected end'],
};

const twoActions: LifecycleSectionState = {
  kind: 'list',
  target,
  hooks: [
    { hook: 'change.apply.before', actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', instructions: 'x' }] },
    {
      hook: 'change.archive.completed',
      actions: [
        { id: 'notify', mode: 'auto', title: 'Notify', instructions: 'x' },
        { id: 'tests', mode: 'auto', title: 'Tests', instructions: 'y' },
      ],
    },
  ],
  presets: [],
};

test('summary names the schema and counts distinct lifecycle actions', () => {
  assert.deepEqual(getProjectSetupSummary({ planningContext: parsed('spec-driven') }, twoActions), {
    schema: 'spec-driven',
    lifecycleActionCount: 2,
  });
  assert.deepEqual(getProjectSetupSummary({ planningContext: parsed('spec-driven') }, { kind: 'empty', target }), {
    schema: 'spec-driven',
    lifecycleActionCount: 0,
  });
});

test('summary leaves out what is unknown', () => {
  // The CLI cannot report lifecycle actions, or has not answered yet.
  assert.deepEqual(getProjectSetupSummary({ planningContext: parsed('spec-driven') }, { kind: 'hidden' }), {
    schema: 'spec-driven',
    lifecycleActionCount: null,
  });
  // An invalid config names no schema; an invalid lifecycle config is a notice, not a count.
  assert.deepEqual(getProjectSetupSummary({ planningContext: invalid }, { kind: 'invalid', target, issues: ['bad'] }), {
    schema: null,
    lifecycleActionCount: null,
  });
  // A config without `schema:` uses the fallback label.
  assert.equal(getProjectSetupSummary({ planningContext: parsed('') }, { kind: 'hidden' }).schema, 'No schema configured');
});

test('notices point at the Project Setup section that explains each problem', () => {
  assert.deepEqual(getProjectSetupNotices({ migrationState: 'config-only', planningContext: invalid }, { kind: 'hidden' }), [
    { kind: 'invalid-config', variant: 'error', section: planningSubsectionId('parseErrors') },
  ]);
  assert.deepEqual(
    getProjectSetupNotices({ migrationState: 'migration-needed', planningContext: parsed('spec-driven') }, { kind: 'hidden' }),
    [{ kind: 'migration-needed', variant: 'warning', section: planningSubsectionId('legacyProjectDoc') }],
  );
  assert.deepEqual(
    getProjectSetupNotices({ migrationState: 'legacy-present', planningContext: parsed('spec-driven') }, { kind: 'hidden' }),
    [{ kind: 'legacy-present', variant: 'info', section: planningSubsectionId('legacyProjectDoc') }],
  );
  assert.deepEqual(
    getProjectSetupNotices(
      { migrationState: 'config-only', planningContext: parsed('spec-driven') },
      { kind: 'invalid', target, issues: ['Unknown hook change.nope'] },
    ),
    [{ kind: 'lifecycle-invalid', variant: 'warning', section: planningSubsectionId('lifecycleActions') }],
  );
});

test('summary counts preset actions with the project\'s', () => {
  const withPreset: LifecycleSectionState = {
    kind: 'list',
    target,
    hooks: [{ hook: 'change.apply.before', actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', instructions: 'x' }] }],
    presets: [
      {
        name: 'strict-tdd',
        hooks: [
          {
            hook: 'change.apply.completed',
            actions: [
              { id: 'run-tests', mode: 'auto', title: 'Run tests', instructions: 'y' },
              { id: 'lint', mode: 'auto', title: 'Lint', instructions: 'z' },
            ],
          },
        ],
      },
    ],
  };
  assert.equal(getProjectSetupSummary({ planningContext: parsed('spec-driven') }, withPreset).lifecycleActionCount, 3);
  // Unknown while the presets cannot load.
  assert.equal(
    getProjectSetupSummary({ planningContext: parsed('spec-driven') }, { kind: 'preset-error', target, issues: ['x'], fix: null })
      .lifecycleActionCount,
    null,
  );
});

test('a preset problem opens Presets, or Lifecycle Actions in a pointer project', () => {
  const problems = [{ name: null, issues: ['Missing collection.'], fix: 'Clone it.' }];
  const section: LifecycleSectionState = { kind: 'preset-error', target, issues: ['Missing collection.'], fix: 'Clone it.' };
  const config = { migrationState: 'config-only' as const, planningContext: parsed('spec-driven') };
  assert.deepEqual(getProjectSetupNotices(config, section, problems), [
    { kind: 'preset-problem', variant: 'warning', section: planningSubsectionId('presets') },
  ]);
  assert.deepEqual(getProjectSetupNotices(config, section, problems, true), [
    { kind: 'preset-problem', variant: 'warning', section: planningSubsectionId('lifecycleActions') },
  ]);
});

test('a clean project has no notices', () => {
  assert.deepEqual(getProjectSetupNotices({ migrationState: 'config-only', planningContext: parsed('spec-driven') }, twoActions), []);
  assert.deepEqual(getProjectSetupNotices({ migrationState: 'config-only', planningContext: parsed('spec-driven') }, { kind: 'hidden' }), []);
  assert.deepEqual(getProjectSetupNotices(null, { kind: 'hidden' }), []);
});

test('a pointer project is any project that declares store:, and its summary names no schema', async () => {
  const { isPointerProject } = await import('./projectSetupSummaryCore');
  assert.equal(isPointerProject({ pointerStoreId: 'team', pointerStoreCheckout: 'shared' }), true);
  assert.equal(isPointerProject({ pointerStoreId: 'team', pointerStoreCheckout: 'dedicated' }), true);
  // A declaration the CLI rejects still plans in a Store.
  assert.equal(isPointerProject({ pointerStoreId: null, pointerStoreCheckout: 'invalid' }), true);
  assert.equal(isPointerProject({ pointerStoreId: null, pointerStoreCheckout: null }), false);
  assert.equal(isPointerProject(null), false);

  // Its own config holds only the pointer: no "No schema configured".
  assert.deepEqual(getProjectSetupSummary({ planningContext: parsed('') }, { kind: 'empty', target }, true), {
    schema: null,
    lifecycleActionCount: 0,
  });
});
