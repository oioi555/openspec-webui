import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  createOpenSpecFolderFinder,
  FOLDER_CHECK_LIMIT_MS,
  listDirectory,
  MAX_UNFINISHED_CHECKS,
} from './directory-listing.js';

// Short enough for the tests, long enough for a busy CI runner to answer the quick checks.
const LIMIT_MS = 300;

/** A check that answers at once, except for folders named `slow*`, which answer on `release()`. */
function fakeCheck() {
  const calls: string[] = [];
  const waiting: Array<() => void> = [];
  let running = 0;
  let mostRunning = 0;
  return {
    calls,
    mostRunning: () => mostRunning,
    release: () => waiting.splice(0).forEach((answer) => answer()),
    check: async (folder: string) => {
      calls.push(folder);
      mostRunning = Math.max(mostRunning, ++running);
      await new Promise<void>((resolve) => (folder.includes('slow') ? waiting.push(resolve) : setImmediate(resolve)));
      running -= 1;
      return !folder.endsWith('plain');
    },
  };
}

test('a folder that does not answer in time is listed without the mark', async () => {
  const root = await mkdtemp(join(tmpdir(), 'directory-listing-'));
  try {
    for (const name of ['alpha', 'plain', 'slow', 'zeta']) await mkdir(join(root, name));
    const fake = fakeCheck();

    const listing = await listDirectory(root, createOpenSpecFolderFinder(fake.check, LIMIT_MS));

    assert.equal(listing.error, undefined);
    assert.deepEqual(
      listing.dirs.map((dir) => [dir.name, dir.hasOpenSpec]),
      [['alpha', true], ['plain', false], ['slow', false], ['zeta', true]],
    );
    fake.release();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('a folder still being checked is not checked again', async () => {
  const fake = fakeCheck();
  const find = createOpenSpecFolderFinder(fake.check, LIMIT_MS);

  assert.deepEqual([...(await find(['slow', 'a']))], ['a']);
  assert.deepEqual([...(await find(['slow', 'b']))], ['b']);
  assert.deepEqual(fake.calls, ['slow', 'a', 'b']);

  fake.release();
  const again = find(['slow']);
  setImmediate(fake.release);
  assert.deepEqual([...(await again)], ['slow']);
});

test('unfinished checks stay within the limit across listings', async () => {
  const fake = fakeCheck();
  const find = createOpenSpecFolderFinder(fake.check, LIMIT_MS);

  const many = Array.from({ length: 20 }, (_, index) => `folder-${index}`);
  assert.equal((await find(many)).size, 20);
  assert.equal(fake.mostRunning(), MAX_UNFINISHED_CHECKS);

  const listings = await Promise.all([find(['slow-1', 'slow-2', 'slow-3', 'a']), find(['slow-4', 'b'])]);
  assert.deepEqual(listings.map((found) => found.size), [0, 0]);
  assert.equal(fake.mostRunning(), MAX_UNFINISHED_CHECKS);

  // Once the slow folders answer, checks run again.
  fake.release();
  await new Promise(setImmediate);
  assert.deepEqual([...(await find(['a']))], ['a']);
});

test('a failing check counts as no openspec folder', async () => {
  const find = createOpenSpecFolderFinder(async () => { throw new Error('unreadable'); }, LIMIT_MS);
  assert.equal((await find(['a', 'b', 'c'])).size, 0);
});

test('the running server never blocks on file access or on starting a command', async () => {
  // One blocking call on a slow network folder would freeze every other request.
  // `index.ts` only looks for its own frontend files, before the server listens.
  const files = (await readdir(import.meta.dirname, { recursive: true }))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts') && file !== 'index.ts');
  assert.ok(files.includes('project-summaries.ts'));
  for (const file of files) {
    const source = await readFile(join(import.meta.dirname, file), 'utf8');
    assert.doesNotMatch(source, /\b[a-z]\w*Sync\(/, file);
    // Commands start through `launch-command.ts`, which waits for their folder first.
    if (file !== 'launch-command.ts') assert.doesNotMatch(source, /import (?!type)[^;]*from '(?:node:)?child_process'/, file);
  }
  assert.equal(FOLDER_CHECK_LIMIT_MS, 1000);
});
