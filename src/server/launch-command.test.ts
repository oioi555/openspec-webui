import assert from 'node:assert/strict';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createCommandLauncher, launchCommand } from './launch-command.js';

const printFolder = ['-e', 'process.stdout.write(process.cwd())'];

function run(folder?: string, args: string[] = printFolder) {
  return new Promise<{ code: unknown; stdout: string }>((resolve) => {
    launchCommand(process.execPath, args, { cwd: folder }, (error, stdout) => resolve({ code: error?.code, stdout }));
  });
}

test('a command starts only after its folder has answered', async () => {
  const events: string[] = [];
  let answer = () => {};
  const launch = createCommandLauncher(
    (folder) => {
      events.push(`wait ${String(folder)}`);
      return new Promise<void>((resolve) => { answer = resolve; });
    },
    (file, _args, _options, callback) => {
      events.push(`start ${file}`);
      callback(null, '', '');
    },
  );

  const finished = new Promise<void>((resolve) => launch('git', [], { cwd: '/slow' }, () => resolve()));
  await new Promise(setImmediate);
  assert.deepEqual(events, ['wait /slow']);

  answer();
  await finished;
  assert.deepEqual(events, ['wait /slow', 'start git']);
});

test('a command runs in its folder, and without one in the current folder', async () => {
  const folder = await realpath(await mkdtemp(join(tmpdir(), 'launch-command-')));
  try {
    assert.deepEqual(await run(folder), { code: undefined, stdout: folder });
    assert.deepEqual(await run(), { code: undefined, stdout: process.cwd() });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('a missing folder and a rejected argument are reported as command errors', async () => {
  assert.equal((await run(join(tmpdir(), 'launch-command-missing', 'folder'))).code, 'ENOENT');
  assert.equal((await run(tmpdir(), ['\0'])).code, 'ERR_INVALID_ARG_VALUE');
});
