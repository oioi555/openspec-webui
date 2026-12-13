import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ExecFileException } from 'node:child_process';

import { normalizeLifecycleActionsOutput, readLifecycleActions } from './lifecycle-actions.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createRoot(config: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'lifecycle-actions-'));
  tempDirs.push(root);
  await mkdir(join(root, 'openspec'), { recursive: true });
  await writeFile(join(root, 'openspec', 'config.yaml'), config, 'utf-8');
  return root;
}

function stubExec(result: { stdout?: string; error?: Partial<ExecFileException> | null }) {
  const calls: Array<{ args: readonly string[]; cwd?: string }> = [];
  const exec = (
    args: readonly string[],
    options: { cwd?: string },
    callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
  ) => {
    calls.push({ args, cwd: options.cwd });
    callback((result.error ?? null) as ExecFileException | null, result.stdout ?? '', '');
  };
  return { exec, calls };
}

const OK_OUTPUT = (root: string) => JSON.stringify({
  root: { path: root, source: 'nearest' },
  hooks: [
    {
      hook: 'change.apply.before',
      actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', description: 'Ping the team.', instructions: 'Tell the team.' }],
    },
    {
      hook: 'change.archive.completed',
      actions: [{ id: 'notify', mode: 'auto', title: 'Notify', instructions: 'Tell the team.' }],
    },
  ],
});

test('readLifecycleActions returns hooks in CLI order with the lifecycle line', async () => {
  const root = await createRoot('schema: spec-driven\n\nlifecycle:\n  actions: {}\n');
  const { exec, calls } = stubExec({ stdout: OK_OUTPUT(root) });

  const result = await readLifecycleActions(root, exec);

  assert.deepEqual(calls, [{ args: ['lifecycle', 'actions', '--json'], cwd: root }]);
  assert.deepEqual(result, {
    status: 'ok',
    configPath: join(root, 'openspec', 'config.yaml'),
    line: 3,
    hooks: [
      {
        hook: 'change.apply.before',
        actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', description: 'Ping the team.', instructions: 'Tell the team.' }],
      },
      {
        hook: 'change.archive.completed',
        actions: [{ id: 'notify', mode: 'auto', title: 'Notify', instructions: 'Tell the team.' }],
      },
    ],
    presets: [],
  });
});

test('readLifecycleActions reports an empty hook list when nothing is configured', async () => {
  const root = await createRoot('schema: spec-driven\n');
  const { exec } = stubExec({ stdout: JSON.stringify({ root: { path: root }, hooks: [] }) });

  const result = await readLifecycleActions(root, exec);

  assert.deepEqual(result, { status: 'ok', configPath: join(root, 'openspec', 'config.yaml'), line: 1, hooks: [], presets: [] });
});

test('readLifecycleActions reports invalid config issues from a failing CLI', async () => {
  const root = await createRoot('schema: spec-driven\nlifecycle:\n  triggers: []\n');
  const stdout = JSON.stringify({
    status: [
      { severity: 'error', code: 'invalid_lifecycle_config', message: "Unknown hook 'change.nope'.", target: 'lifecycle', fix: 'Fix it.' },
      { severity: 'error', code: 'invalid_lifecycle_config', message: "Mode 'always' is not supported.", target: 'lifecycle', fix: 'Fix it.' },
    ],
  });
  const { exec } = stubExec({ stdout, error: { code: 1 } as unknown as ExecFileException });

  const result = await readLifecycleActions(root, exec);

  assert.deepEqual(result, {
    status: 'invalid',
    configPath: join(root, 'openspec', 'config.yaml'),
    line: 2,
    issues: ["Unknown hook 'change.nope'.", "Mode 'always' is not supported."],
  });
});

test('readLifecycleActions uses the config of the root the CLI resolved', async () => {
  const project = await createRoot('store: team\n');
  const store = await createRoot('schema: spec-driven\nlifecycle:\n  actions: {}\n');
  const { exec } = stubExec({ stdout: JSON.stringify({ root: { path: store, source: 'store' }, hooks: [] }) });

  const result = await readLifecycleActions(project, exec);

  assert.equal(result.status, 'ok');
  assert.equal(result.status === 'ok' && result.configPath, join(store, 'openspec', 'config.yaml'));
  assert.equal(result.status === 'ok' && result.line, 2);
});

test('readLifecycleActions is unavailable without a usable CLI', async () => {
  const root = await createRoot('schema: spec-driven\n');

  const missing = stubExec({ error: { code: 'ENOENT' } as unknown as ExecFileException });
  assert.deepEqual(await readLifecycleActions(root, missing.exec), { status: 'unavailable' });

  const old = stubExec({ stdout: '', error: { code: 1 } as unknown as ExecFileException });
  assert.deepEqual(await readLifecycleActions(root, old.exec), { status: 'unavailable' });

  const throwing = (() => {
    throw new Error('spawn failed');
  }) as unknown as Parameters<typeof readLifecycleActions>[1];
  assert.deepEqual(await readLifecycleActions(root, throwing), { status: 'unavailable' });
});

test('normalizeLifecycleActionsOutput drops malformed entries and unknown shapes', () => {
  assert.deepEqual(normalizeLifecycleActionsOutput("error: unknown command 'lifecycle'"), { status: 'unavailable' });
  assert.deepEqual(normalizeLifecycleActionsOutput('[]'), { status: 'unavailable' });
  assert.deepEqual(normalizeLifecycleActionsOutput('{"status":[]}'), { status: 'unavailable' });
  assert.deepEqual(
    normalizeLifecycleActionsOutput(JSON.stringify({
      hooks: [
        { hook: 'change.create.before', actions: [{ id: 'a', mode: 'always', instructions: 'x' }, { id: 'b', mode: 'auto', instructions: 'y' }] },
        { hook: '', actions: [] },
      ],
    })),
    { status: 'ok', root: null, hooks: [{ hook: 'change.create.before', actions: [{ id: 'b', mode: 'auto', title: 'b', instructions: 'y' }] }], presets: [] },
  );
});

// Shapes recorded from `openspec lifecycle actions --json` (OpenSpec 2.4.0).
test('readLifecycleActions keeps each linked preset\'s actions and errors', async () => {
  const root = await createRoot('schema: spec-driven\npresets:\n  - path: ../presets\n    use: [strict-tdd, broken]\nlifecycle:\n  actions: {}\n');
  const stdout = JSON.stringify({
    root: { path: root, source: 'nearest' },
    hooks: [
      { hook: 'change.archive.before', actions: [{ id: 'check', mode: 'suggest', title: 'Check', instructions: 'Check it.' }] },
    ],
    presets: [
      {
        name: 'strict-tdd',
        hooks: [
          { hook: 'change.apply.completed', actions: [{ id: 'run-tests', mode: 'auto', title: 'Run tests', instructions: 'Run npm test.' }] },
        ],
      },
      { name: 'broken', error: { issues: ["Action 'x' is defined twice."], fix: 'Rename one action.' } },
      { hooks: [] },
    ],
  });
  const { exec } = stubExec({ stdout });

  const result = await readLifecycleActions(root, exec);

  assert.deepEqual(result, {
    status: 'ok',
    configPath: join(root, 'openspec', 'config.yaml'),
    line: 5,
    hooks: [
      { hook: 'change.archive.before', actions: [{ id: 'check', mode: 'suggest', title: 'Check', instructions: 'Check it.' }] },
    ],
    presets: [
      {
        name: 'strict-tdd',
        hooks: [
          { hook: 'change.apply.completed', actions: [{ id: 'run-tests', mode: 'auto', title: 'Run tests', instructions: 'Run npm test.' }] },
        ],
      },
      { name: 'broken', error: { issues: ["Action 'x' is defined twice."], fix: 'Rename one action.' } },
    ],
  });
});

test('readLifecycleActions reports a preset collection failure as a preset error', async () => {
  const root = await createRoot('schema: spec-driven\npresets:\n  - repo: https://example.invalid/x.git\n    sha: 3f9c2e1a\n    use: [strict-tdd]\nlifecycle:\n  actions: {}\n');
  const stdout = JSON.stringify({
    status: [
      {
        severity: 'error',
        code: 'preset_download_failed',
        message: "Couldn't download the preset collection https://example.invalid/x.git.",
        target: 'preset',
        fix: 'Run openspec list somewhere with internet access.',
      },
    ],
  });
  const { exec } = stubExec({ stdout, error: { code: 1 } as unknown as ExecFileException });

  const result = await readLifecycleActions(root, exec);

  assert.deepEqual(result, {
    status: 'preset-error',
    configPath: join(root, 'openspec', 'config.yaml'),
    line: 2,
    issues: ["Couldn't download the preset collection https://example.invalid/x.git."],
    fix: 'Run openspec list somewhere with internet access.',
  });
});

test('normalizeLifecycleActionsOutput keeps a mixed failure invalid', () => {
  const stdout = JSON.stringify({
    status: [
      { code: 'preset_collection_missing', message: 'Missing collection.', fix: 'Clone it.' },
      { code: 'invalid_lifecycle_config', message: "Unknown hook 'change.nope'.", fix: 'Fix it.' },
    ],
  });

  assert.deepEqual(normalizeLifecycleActionsOutput(stdout), {
    status: 'invalid',
    root: null,
    issues: ['Missing collection.', "Unknown hook 'change.nope'."],
  });
});
