import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { normalizePlanningRootOutput, readPlanningRootConfig } from './planning-root-config.js';

const sandbox = await mkdtemp(join(tmpdir(), 'openspec-webui-planning-root-'));
after(() => rm(sandbox, { recursive: true, force: true }));

async function storeWith(name: string, config: string): Promise<string> {
  const root = join(sandbox, name);
  await mkdir(join(root, 'openspec', 'specs'), { recursive: true });
  await mkdir(join(root, 'openspec', 'changes'), { recursive: true });
  await writeFile(join(root, 'openspec', 'config.yaml'), config);
  return root;
}

// Shaped like `openspec context --json` (2.4.1) run in a pointer project.
const contextAnswer = (root: string) => JSON.stringify({ root: { path: root, source: 'declared', store_id: 'team', role: 'openspec_root' }, members: [], status: [] });
const unregistered = JSON.stringify({
  root: null,
  members: [],
  status: [{ severity: 'error', code: 'no_registered_stores', message: "Unknown store 'team'. No stores are registered.", target: 'store.id' }],
});
const unbound = JSON.stringify({
  root: null,
  status: [
    { severity: 'warning', code: 'something_else', message: 'ignored' },
    { severity: 'error', code: 'store_checkout_unbound', message: "This project needs its own checkout of 'team'." },
  ],
});

function answering(stdout: string, error: { code?: string | number } | null = null) {
  const calls: Array<{ args: readonly string[]; cwd?: string }> = [];
  const exec = (args: readonly string[], options: { cwd?: string }, callback: (error: never, stdout: string, stderr: string) => void) => {
    calls.push({ args, cwd: options.cwd });
    callback((error ? Object.assign(new Error('exit'), error) : null) as never, stdout, '');
  };
  return { exec, calls };
}

test('normalizePlanningRootOutput reads the root, the first error, or nothing', () => {
  assert.deepEqual(normalizePlanningRootOutput(contextAnswer('/s/team')), { kind: 'root', path: '/s/team', storeId: 'team' });
  assert.deepEqual(normalizePlanningRootOutput(unregistered), {
    kind: 'error', code: 'no_registered_stores', message: "Unknown store 'team'. No stores are registered.",
  });
  assert.deepEqual(normalizePlanningRootOutput(unbound).kind, 'error');
  assert.deepEqual(normalizePlanningRootOutput('not json'), { kind: 'unavailable' });
  assert.deepEqual(normalizePlanningRootOutput('{"root":{"path":""}}'), { kind: 'unavailable' });
});

test('readPlanningRootConfig parses the resolved root config', async () => {
  const root = await storeWith('team', 'schema: spec-driven\ncontext: |\n  Store context.\noperations:\n  archive:\n    guidance:\n      - Summarize.\n');
  const { exec, calls } = answering(contextAnswer(root));
  const result = await readPlanningRootConfig('/projects/app', exec);
  assert.deepEqual(calls, [{ args: ['context', '--json'], cwd: '/projects/app' }]);
  assert.equal(result.status, 'ok');
  if (result.status === 'ok') {
    assert.equal(result.storeId, 'team');
    assert.equal(result.rootPath, root);
    assert.equal(result.planningContext.aiContext, 'Store context.');
    assert.equal(result.planningContext.source.path, join(root, 'openspec', 'config.yaml'));
    assert.deepEqual(result.planningContext.operationGuidance, [{ operation: 'archive', guidance: ['Summarize.'] }]);
  }
});

test('readPlanningRootConfig passes on the CLI reason when the root cannot be resolved', async () => {
  // The CLI exits non-zero and still prints its JSON.
  assert.deepEqual(await readPlanningRootConfig('/p', answering(unregistered, { code: 1 }).exec), {
    status: 'error', code: 'no_registered_stores', message: "Unknown store 'team'. No stores are registered.",
  });
  assert.deepEqual(await readPlanningRootConfig('/p', answering(unbound, { code: 1 }).exec), {
    status: 'error', code: 'store_checkout_unbound', message: "This project needs its own checkout of 'team'.",
  });
});

test('readPlanningRootConfig reports an unparsable Store config, a missing CLI, and garbage', async () => {
  const broken = await storeWith('broken', 'schema: [unclosed\n');
  const invalid = await readPlanningRootConfig('/p', answering(contextAnswer(broken)).exec);
  assert.equal(invalid.status, 'error');
  assert.equal(invalid.status === 'error' && invalid.code, 'store_config_invalid');

  assert.deepEqual(await readPlanningRootConfig('/p', answering('', { code: 'ENOENT' }).exec), { status: 'unavailable' });
  assert.deepEqual(await readPlanningRootConfig('/p', answering('Unable to check').exec), { status: 'unavailable' });
});
