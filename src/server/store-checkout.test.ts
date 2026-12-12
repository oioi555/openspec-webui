import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ExecFileException } from 'node:child_process';

import { normalizeStoreCheckoutOutput, readStoreCheckout } from './store-checkout.js';

// Shapes recorded from `openspec context --json` with OpenSpec 2.4.0.
const BOUND_OUTPUT = JSON.stringify({
  root: {
    path: '/work/app/openspec/.local/team-plans',
    source: 'declared',
    store_id: 'team-plans',
    binding: '/work/app/openspec/.local/store-checkout.yaml',
    role: 'openspec_root',
  },
  members: [],
  status: [],
});

function errorOutput(code: string, message: string, recovery?: 'agent' | 'user') {
  return JSON.stringify({
    root: null,
    members: [],
    status: [{
      severity: 'error',
      code,
      message,
      target: 'store.checkout',
      fix: 'Agent-facing text the WebUI does not show.',
      ...(recovery ? { recovery } : {}),
    }],
  });
}

test('normalizeStoreCheckoutOutput reports the bound checkout and its binding file', () => {
  assert.deepEqual(normalizeStoreCheckoutOutput(BOUND_OUTPUT), {
    kind: 'bound',
    storeId: 'team-plans',
    path: '/work/app/openspec/.local/team-plans',
    binding: '/work/app/openspec/.local/store-checkout.yaml',
  });
});

test('normalizeStoreCheckoutOutput reports the CLI error code and message without the fix', () => {
  assert.deepEqual(
    normalizeStoreCheckoutOutput(errorOutput('store_checkout_unbound', "This project needs its own checkout of 'team-plans'.", 'agent')),
    { kind: 'error', code: 'store_checkout_unbound', message: "This project needs its own checkout of 'team-plans'." },
  );
  assert.deepEqual(
    normalizeStoreCheckoutOutput(errorOutput(
      'store_checkout_binding_invalid',
      "This project's store checkout is unavailable: /work/app/openspec/.local/team-plans does not exist.",
      'user',
    )),
    {
      kind: 'error',
      code: 'store_checkout_binding_invalid',
      message: "This project's store checkout is unavailable: /work/app/openspec/.local/team-plans does not exist.",
    },
  );
  assert.deepEqual(
    normalizeStoreCheckoutOutput(errorOutput(
      'invalid_store_pointer',
      "Invalid store declaration in /work/app/openspec/config.yaml: a store map needs an id, and may only add checkout set to 'shared' or 'dedicated'.",
    )),
    {
      kind: 'error',
      code: 'invalid_store_pointer',
      message: "Invalid store declaration in /work/app/openspec/config.yaml: a store map needs an id, and may only add checkout set to 'shared' or 'dedicated'.",
    },
  );
});

test('normalizeStoreCheckoutOutput skips warnings and keeps the first error', () => {
  const output = JSON.stringify({
    root: null,
    status: [
      { severity: 'warning', code: 'something_minor', message: 'Minor.' },
      { severity: 'error', code: 'store_checkout_project_mismatch', message: 'Nested checkout.' },
      { severity: 'error', code: 'later_error', message: 'Later.' },
    ],
  });
  assert.deepEqual(normalizeStoreCheckoutOutput(output), {
    kind: 'error',
    code: 'store_checkout_project_mismatch',
    message: 'Nested checkout.',
  });
});

test('normalizeStoreCheckoutOutput is unavailable for text, a root without binding, and no error entry', () => {
  assert.deepEqual(normalizeStoreCheckoutOutput("error: unknown command 'context'\n"), { kind: 'unavailable' });
  assert.deepEqual(normalizeStoreCheckoutOutput('[]'), { kind: 'unavailable' });
  assert.deepEqual(
    normalizeStoreCheckoutOutput(JSON.stringify({ root: { path: '/work/team-plans', source: 'declared', store_id: 'team-plans' }, status: [] })),
    { kind: 'unavailable' },
  );
  assert.deepEqual(normalizeStoreCheckoutOutput(JSON.stringify({ root: null, status: [] })), { kind: 'unavailable' });
});

function stubExec(result: { stdout?: string; error?: Partial<ExecFileException> | null }) {
  const calls: Array<{ args: readonly string[]; cwd?: string; timeout?: number }> = [];
  const exec = (
    args: readonly string[],
    options: { cwd?: string; timeout?: number },
    callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
  ) => {
    calls.push({ args, cwd: options.cwd, timeout: options.timeout });
    callback((result.error ?? null) as ExecFileException | null, result.stdout ?? '', '');
  };
  return { exec, calls };
}

test('readStoreCheckout runs context --json in the project root with a timeout', async () => {
  const { exec, calls } = stubExec({ stdout: BOUND_OUTPUT });
  const result = await readStoreCheckout('/work/app', exec);

  assert.equal(result.kind, 'bound');
  assert.deepEqual(calls, [{ args: ['context', '--json'], cwd: '/work/app', timeout: 15_000 }]);
});

test('readStoreCheckout reads the error output of a failing command', async () => {
  const { exec } = stubExec({
    stdout: errorOutput('store_checkout_unbound', 'Needs a checkout.', 'agent'),
    error: { code: 1 } as unknown as Partial<ExecFileException>,
  });
  assert.deepEqual(await readStoreCheckout('/work/app', exec), {
    kind: 'error',
    code: 'store_checkout_unbound',
    message: 'Needs a checkout.',
  });
});

test('readStoreCheckout is unavailable without the CLI', async () => {
  const { exec } = stubExec({ error: { code: 'ENOENT' } });
  assert.deepEqual(await readStoreCheckout('/work/app', exec), { kind: 'unavailable' });

  const throwing = () => {
    throw new Error('spawn failed');
  };
  assert.deepEqual(await readStoreCheckout('/work/app', throwing), { kind: 'unavailable' });
});
