import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ExecFileException } from 'node:child_process';

import { normalizePresetContextOutput, readPresetContext } from './preset-context.js';

// Shapes recorded from `openspec instructions create --json` (OpenSpec 2.4.0).
const ROOT = { path: '/work/project', source: 'nearest' };

test('normalizePresetContextOutput reads the default preset and the merged context', () => {
  assert.deepEqual(
    normalizePresetContextOutput(JSON.stringify({ preset: 'strict-tdd', context: 'Use TDD.\n\nProject own context.', root: ROOT })),
    { status: 'ok', preset: 'strict-tdd', context: 'Use TDD.\n\nProject own context.' },
  );
  // No presets: the project's context alone.
  assert.deepEqual(
    normalizePresetContextOutput(JSON.stringify({ context: 'Only mine.', root: ROOT })),
    { status: 'ok', preset: null, context: 'Only mine.' },
  );
  // No context anywhere.
  assert.deepEqual(normalizePresetContextOutput(JSON.stringify({ root: ROOT })), { status: 'ok', preset: null, context: '' });
});

test('normalizePresetContextOutput is unavailable on failures and unknown shapes', () => {
  const failed = JSON.stringify({
    root: ROOT,
    status: [{ severity: 'error', code: 'preset_download_failed', message: "Couldn't download.", fix: 'Retry.' }],
  });
  assert.deepEqual(normalizePresetContextOutput(failed), { status: 'unavailable' });
  // A CLI before `instructions create` reports a change error without a root.
  assert.deepEqual(normalizePresetContextOutput(JSON.stringify({ error: 'Missing required option --change' })), { status: 'unavailable' });
  assert.deepEqual(normalizePresetContextOutput('Usage: openspec instructions'), { status: 'unavailable' });
  assert.deepEqual(normalizePresetContextOutput('[]'), { status: 'unavailable' });
});

test('readPresetContext runs instructions create in the project root', async () => {
  const calls: Array<{ args: readonly string[]; cwd?: string }> = [];
  const exec = (
    args: readonly string[],
    options: { cwd?: string },
    callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
  ) => {
    calls.push({ args, cwd: options.cwd });
    callback(null, JSON.stringify({ preset: 'strict-tdd', context: 'Use TDD.', root: ROOT }), '');
  };

  assert.deepEqual(await readPresetContext('/work/project', exec), { status: 'ok', preset: 'strict-tdd', context: 'Use TDD.' });
  assert.deepEqual(calls, [{ args: ['instructions', 'create', '--json'], cwd: '/work/project' }]);

  const missing = (_args: readonly string[], _options: unknown, callback: (error: ExecFileException | null, stdout: string, stderr: string) => void) => {
    callback({ code: 'ENOENT' } as unknown as ExecFileException, '', '');
  };
  assert.deepEqual(await readPresetContext('/work/project', missing), { status: 'unavailable' });

  const throwing = (() => {
    throw new Error('spawn failed');
  }) as unknown as Parameters<typeof readPresetContext>[1];
  assert.deepEqual(await readPresetContext('/work/project', throwing), { status: 'unavailable' });
});
