import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { normalizeOperationGuidance, normalizePointerStore, parseProject } from './project.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function createConfigYaml(options: {
  schema?: string;
  context?: string;
  guidance?: string;
} = {}): string {
  const schema = options.schema ?? 'default-workflow';
  const context = options.context ?? 'Primary project context.';
  const guidance = options.guidance ?? 'Follow the project workflow.';
  const indent = (value: string) =>
    value
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');

  return `schema: |\n${indent(schema)}\ncontext: |\n${indent(context)}\nrules:\n  tasks:\n    guidance: ${guidance}\n`;
}

async function createProjectFixture(name: string, options: { configYaml?: string; projectMd?: string } = {}) {
  const sandbox = await createTempDir('openspec-webui-parser-project-');
  const openspecPath = join(sandbox, name, 'openspec');
  await mkdir(openspecPath, { recursive: true });

  await writeFile(join(openspecPath, 'config.yaml'), options.configYaml ?? createConfigYaml(), 'utf8');

  if (options.projectMd !== undefined) {
    await writeFile(join(openspecPath, 'project.md'), options.projectMd, 'utf8');
  }

  return openspecPath;
}

test('parseProject reads config.yaml planning context', async () => {
  const openspecPath = await createProjectFixture('alpha-project', {
    configYaml: createConfigYaml({
      schema: 'review-workflow',
      context: 'Alpha planning context.\nSecond line.',
      guidance: 'Keep alpha tasks in sync.',
    }),
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, ['project.md not found']);
  assert.equal(result.data?.name, 'Alpha Project');
  assert.equal(result.data?.description, 'Alpha planning context.');
  assert.equal(result.data?.path, join(openspecPath, 'config.yaml'));
  assert.deepEqual(result.data?.planningContext, {
    source: {
      path: join(openspecPath, 'config.yaml'),
      type: 'config',
    },
    status: 'parsed',
    aiContext: 'Alpha planning context.\nSecond line.',
    artifactRules: [
      {
        artifactId: 'tasks',
        title: 'Tasks',
        content: 'guidance:\nKeep alpha tasks in sync.',
        items: [{ label: 'guidance', value: 'Keep alpha tasks in sync.' }],
      },
    ],
    workflowSchema: 'review-workflow',
    keyLines: { schema: 1, context: 3, rules: 6 },
    presetLinks: [],
    operationGuidance: [],
  });
  assert.equal(result.data?.legacyProjectDoc, null);
  assert.equal(result.data?.migrationState, 'config-only');
  assert.match(result.data?.content ?? '', /Source: .*config\.yaml/);
});

test('parseProject preserves legacy project.md alongside config.yaml', async () => {
  const openspecPath = await createProjectFixture('legacy-present-project', {
    configYaml: createConfigYaml({
      context: 'Structured context for migrated project.',
    }),
    projectMd: '# Legacy Present Project\n\nLegacy summary paragraph.\n\n## Notes\n\nOlder details.\n',
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.data?.migrationState, 'legacy-present');
  assert.equal(result.data?.legacyProjectDoc?.path, join(openspecPath, 'project.md'));
  assert.equal(
    result.data?.legacyProjectDoc?.content,
    '# Legacy Present Project\n\nLegacy summary paragraph.\n\n## Notes\n\nOlder details.\n'
  );
  assert.match(result.data?.content ?? '', /## Legacy project\.md \(Deprecated\)/);
});

test('parseProject marks migration-needed when only legacy project.md contains context', async () => {
  const openspecPath = await createProjectFixture('migration-needed-project', {
    configYaml: createConfigYaml({
      context: '',
      guidance: 'Migrate legacy documentation.',
    }),
    projectMd: '# Migration Needed Project\n\nLegacy context still lives here.\n',
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.data?.description, '');
  assert.equal(result.data?.migrationState, 'migration-needed');
  assert.equal(result.data?.planningContext.status, 'parsed');
  assert.equal(result.data?.planningContext.aiContext, '');
  assert.equal(result.data?.legacyProjectDoc?.description, 'Legacy context still lives here.');
});

test('parseProject returns degraded invalid planning context for malformed config.yaml', async () => {
  const openspecPath = await createProjectFixture('invalid-config-project', {
    configYaml: `schema: default-workflow\ncontext: "Broken "quote" content"\n`,
    projectMd: '# Invalid Config Project\n\nLegacy context is still available.\n',
  });

  const result = await parseProject(openspecPath);

  assert.ok(result.data);
  assert.ok(result.errors.length > 0);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.data?.name, 'Invalid Config Project');
  assert.equal(result.data?.description, '');
  assert.equal(result.data?.migrationState, 'migration-needed');
  assert.equal(result.data?.planningContext.status, 'invalid');
  assert.equal(
    result.data?.planningContext.rawConfig,
    `schema: default-workflow\ncontext: "Broken "quote" content"\n`
  );
  assert.equal(result.data?.planningContext.parseErrors.length, result.errors.length);
  assert.equal(result.data?.planningContext.firstErrorLine, 2);
  assert.match(result.data?.content ?? '', /## Parse Errors/);
  assert.match(result.data?.content ?? '', /## Raw config\.yaml/);
  assert.equal(result.data?.legacyProjectDoc?.description, 'Legacy context is still available.');
});

test('parseProject returns null data when config.yaml is missing', async () => {
  const sandbox = await createTempDir('openspec-webui-parser-project-');
  const openspecPath = join(sandbox, 'no-config', 'openspec');
  await mkdir(openspecPath, { recursive: true });

  const result = await parseProject(openspecPath);

  assert.equal(result.data, null);
  assert.deepEqual(result.errors, ['config.yaml not found']);
});

test('parseProject parses store pointer and references relationship facts', async () => {
  const openspecPath = await createProjectFixture('pointer-project', {
    configYaml: `schema: default-workflow\ncontext: |\n  Pointer project context.\nstore: planning-store-1\nreferences:\n  - ref-store-a\n  - ref-store-b\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.pointerStoreId, 'planning-store-1');
  assert.equal(result.data?.pointerStoreCheckout, 'shared');
  assert.deepEqual(result.data?.referenceStoreIds, ['ref-store-a', 'ref-store-b']);
});

test('parseProject reads the store map form with a dedicated checkout', async () => {
  const openspecPath = await createProjectFixture('dedicated-pointer-project', {
    configYaml: `store:\n  id: team-plans\n  checkout: dedicated\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.pointerStoreId, 'team-plans');
  assert.equal(result.data?.pointerStoreCheckout, 'dedicated');
});

test('normalizePointerStore reads a plain id and the map form like the OpenSpec CLI', () => {
  assert.deepEqual(normalizePointerStore('team-plans'), { id: 'team-plans', checkout: 'shared' });
  assert.deepEqual(normalizePointerStore('  team-plans  '), { id: 'team-plans', checkout: 'shared' });
  assert.deepEqual(normalizePointerStore({ id: 'team-plans' }), { id: 'team-plans', checkout: 'shared' });
  assert.deepEqual(normalizePointerStore({ id: 'team-plans', checkout: 'shared' }), { id: 'team-plans', checkout: 'shared' });
  assert.deepEqual(normalizePointerStore({ id: 'team-plans', checkout: 'dedicated' }), { id: 'team-plans', checkout: 'dedicated' });
});

test('normalizePointerStore marks a store map the CLI rejects as invalid', () => {
  assert.deepEqual(normalizePointerStore({ id: 'team-plans', checkout: 'isolated' }), { id: 'team-plans', checkout: 'invalid' });
  assert.deepEqual(normalizePointerStore({ id: 'team-plans', chekout: 'dedicated' }), { id: 'team-plans', checkout: 'invalid' });
  assert.deepEqual(normalizePointerStore({ checkout: 'dedicated' }), { id: null, checkout: 'invalid' });
  assert.deepEqual(normalizePointerStore({ id: '  ', checkout: 'dedicated' }), { id: null, checkout: 'invalid' });
  assert.deepEqual(normalizePointerStore({ id: 42 }), { id: null, checkout: 'invalid' });
});

test('normalizePointerStore keeps other shapes as no declaration', () => {
  assert.equal(normalizePointerStore(undefined), null);
  assert.equal(normalizePointerStore(''), null);
  assert.equal(normalizePointerStore(42), null);
  assert.equal(normalizePointerStore(true), null);
  assert.equal(normalizePointerStore(['team-plans']), null);
});

test('parseProject reports an id-less store map as invalid and degrades other optional shapes', async () => {
  const openspecPath = await createProjectFixture('degraded-shapes-project', {
    configYaml: `schema: default-workflow\ncontext: |\n  Degraded shapes context.\nstore:\n  nested: object\nreferences: not-an-array\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.pointerStoreId, null);
  assert.equal(result.data?.pointerStoreCheckout, 'invalid');
  assert.deepEqual(result.data?.referenceStoreIds, []);
});

test('parseProject defaults relationship facts to null/empty when absent', async () => {
  const openspecPath = await createProjectFixture('plain-project');

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.pointerStoreId, null);
  assert.deepEqual(result.data?.referenceStoreIds, []);
});

test('parseProject normalizes references with object entries, trims, and dedupes', async () => {
  const openspecPath = await createProjectFixture('ref-objects-project', {
    configYaml: `schema: default-workflow\ncontext: |\n  Ref objects context.\nreferences:\n  - ref-a\n  - { id: ref-b, remote: git@example.com:ref-b.git }\n  - '  ref-a  '\n  - { id: '  ref-c  ' }\n  - 42\n  - { id: 123 }\n  - ref-b\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  // ref-a appears twice (string + trimmed duplicate) -> once; ref-b twice -> once;
  // ref-c trimmed; invalid entries (42, {id:123}) ignored.
  assert.deepEqual(result.data?.referenceStoreIds, ['ref-a', 'ref-b', 'ref-c']);
});

test('parseProject reads config.yml when config.yaml is absent', async () => {
  const sandbox = await createTempDir('openspec-webui-parser-project-');
  const openspecPath = join(sandbox, 'yml-project', 'openspec');
  await mkdir(openspecPath, { recursive: true });

  await writeFile(
    join(openspecPath, 'config.yml'),
    `schema: default-workflow\ncontext: |\n  Yml context.\nstore: yml-store\nreferences:\n  - yml-ref\n`,
    'utf8'
  );

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.path, join(openspecPath, 'config.yml'));
  assert.equal(result.data?.pointerStoreId, 'yml-store');
  assert.deepEqual(result.data?.referenceStoreIds, ['yml-ref']);
});

test('parseProject prefers config.yaml when both config.yaml and config.yml exist', async () => {
  const sandbox = await createTempDir('openspec-webui-parser-project-');
  const openspecPath = join(sandbox, 'both-config-project', 'openspec');
  await mkdir(openspecPath, { recursive: true });

  await writeFile(
    join(openspecPath, 'config.yaml'),
    `schema: default-workflow\ncontext: |\n  Yaml context.\nstore: yaml-store\n`,
    'utf8'
  );
  await writeFile(
    join(openspecPath, 'config.yml'),
    `schema: default-workflow\ncontext: |\n  Yml context.\nstore: yml-store\n`,
    'utf8'
  );

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.path, join(openspecPath, 'config.yaml'));
  assert.equal(result.data?.pointerStoreId, 'yaml-store');
});

test('parseProject keeps the planning context when only the lifecycle block has duplicate keys', async () => {
  const openspecPath = await createProjectFixture('lifecycle-duplicate-project', {
    configYaml: `${createConfigYaml({ context: 'Lifecycle-tolerant context.' })}lifecycle:\n  actions:\n    notify:\n      title: One\n      title: Two\n      instructions: Tell the team.\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.planningContext.status, 'parsed');
  if (result.data?.planningContext.status === 'parsed') {
    assert.equal(result.data.planningContext.aiContext, 'Lifecycle-tolerant context.');
    assert.equal(result.data.planningContext.artifactRules.length, 1);
    assert.equal(result.data.planningContext.keyLines.lifecycle, 8);
  }
});

test('parseProject keeps the planning context when the lifecycle key repeats', async () => {
  const openspecPath = await createProjectFixture('lifecycle-repeated-project', {
    configYaml: `${createConfigYaml()}lifecycle: {}\nlifecycle: {}\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.planningContext.status, 'parsed');
});

test('parseProject still marks a duplicate top-level schema invalid', async () => {
  const openspecPath = await createProjectFixture('duplicate-schema-project', {
    configYaml: `schema: one\nschema: two\nlifecycle: {}\n`,
  });

  const result = await parseProject(openspecPath);

  assert.ok(result.errors.length > 0);
  assert.equal(result.data?.planningContext.status, 'invalid');
});

test('parseProject reads linked presets leniently', async () => {
  const openspecPath = await createProjectFixture('preset-project', {
    configYaml: `${createConfigYaml()}presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e
    use: [strict-tdd, 42, '']
  - path: ../shared-presets
    use: [lightweight]
  - repo: https://github.com/acme/no-sha
    use: [x]
  - repo: https://github.com/acme/both
    sha: abc
    path: ./both
  - just-a-string
`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.planningContext.status, 'parsed');
  if (result.data?.planningContext.status === 'parsed') {
    assert.deepEqual(result.data.planningContext.presetLinks, [
      {
        kind: 'repo',
        repo: 'https://github.com/acme/openspec-presets',
        sha: '3f9c2e1a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e',
        use: ['strict-tdd'],
      },
      { kind: 'path', path: '../shared-presets', use: ['lightweight'] },
    ]);
    assert.equal(result.data.planningContext.keyLines.presets, 8);
  }
});

test('parseProject ignores a presets value that is not a list', async () => {
  const openspecPath = await createProjectFixture('preset-map-project', {
    configYaml: `${createConfigYaml()}presets:\n  repo: https://github.com/acme/openspec-presets\n`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  if (result.data?.planningContext.status === 'parsed') {
    assert.deepEqual(result.data.planningContext.presetLinks, []);
  }
});

test('parseProject reads operations guidance for apply and archive only', async () => {
  const openspecPath = await createProjectFixture('operations-project', {
    configYaml: `${createConfigYaml()}operations:
  archive:
    guidance:
      - Summarize what shipped before archiving
  verify:
    guidance:
      - Not read by OpenSpec
  apply:
    guidance:
      - Run the linter before marking a task complete
      - '   '
      - 42
`,
  });

  const result = await parseProject(openspecPath);

  assert.deepEqual(result.errors, []);
  assert.equal(result.data?.planningContext.status, 'parsed');
  if (result.data?.planningContext.status === 'parsed') {
    assert.deepEqual(result.data.planningContext.operationGuidance, [
      { operation: 'apply', guidance: ['Run the linter before marking a task complete'] },
      { operation: 'archive', guidance: ['Summarize what shipped before archiving'] },
    ]);
    assert.equal(typeof result.data.planningContext.keyLines.operations, 'number');
  }
});

test('normalizeOperationGuidance drops anything OpenSpec does not read', () => {
  assert.deepEqual(normalizeOperationGuidance(undefined), []);
  assert.deepEqual(normalizeOperationGuidance(['apply']), []);
  assert.deepEqual(normalizeOperationGuidance({ apply: { guidance: 'one line' } }), []);
  assert.deepEqual(normalizeOperationGuidance({ apply: ['x'], verify: { guidance: ['y'] } }), []);
  assert.deepEqual(normalizeOperationGuidance({ archive: { guidance: [' Keep it short. '] } }), [
    { operation: 'archive', guidance: ['Keep it short.'] },
  ]);
});
