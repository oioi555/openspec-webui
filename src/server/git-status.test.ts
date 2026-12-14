import assert from 'node:assert/strict';
import { execFile, execFileSync, type ExecFileException } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, test } from 'node:test';

import type { GitStatusResponse } from '../shared/types.js';
import { createGitStatusReader, parseGitLog, parseGitStatus, parseGitWorktrees, type GitExec } from './git-status.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function makeDir(): Promise<string> {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'openspec-webui-git-')));
  tempDirs.push(dir);
  return dir;
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
  );
}

async function makeRepo(): Promise<string> {
  const root = await makeDir();
  git(root, 'init', '-q', '-b', 'main');
  return root;
}

async function commit(root: string, file: string, message: string) {
  await writeFile(join(root, file), `${message}\n`);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', message);
}

async function readRepo(root: string): Promise<Extract<GitStatusResponse, { kind: 'repository' }>> {
  const status = await createGitStatusReader().read(root);
  assert.equal(status.kind, 'repository');
  return status as Extract<GitStatusResponse, { kind: 'repository' }>;
}

const FIELDS = 'N... 100644 100644 100644 aaaa bbbb';

test('parseGitStatus reads the branch, the counts, and every kind of change', () => {
  const status = parseGitStatus(
    [
      '# branch.oid 1234567890',
      '# branch.head feature/x',
      '# branch.upstream origin/feature/x',
      '# branch.ab +2 -1',
      `1 .M ${FIELDS} src/a file.ts`,
      `1 A. ${FIELDS} 日本語.md`,
      `1 .D ${FIELDS} gone.ts`,
      `2 R. ${FIELDS} R100 new name.ts`,
      'old name.ts',
      'u UU N... 100644 100644 100644 100644 aaaa bbbb cccc both.ts',
      '? notes.txt',
      '',
    ].join('\0')
  );

  assert.deepEqual(status, {
    head: '1234567890',
    branch: 'feature/x',
    upstream: 'origin/feature/x',
    ahead: 2,
    behind: 1,
    files: [
      { path: 'src/a file.ts', kind: 'modified' },
      { path: '日本語.md', kind: 'added' },
      { path: 'gone.ts', kind: 'deleted' },
      { path: 'new name.ts', kind: 'renamed' },
      { path: 'both.ts', kind: 'conflicted' },
      { path: 'notes.txt', kind: 'untracked' },
    ],
  });
});

test('parseGitStatus handles no upstream, a detached HEAD, no commits, and a recreated file', () => {
  const detached = parseGitStatus('# branch.oid abc\0# branch.head (detached)\0');
  assert.equal(detached.branch, null);
  assert.equal(detached.head, 'abc');
  assert.equal(detached.upstream, null);
  assert.equal(detached.ahead, null);

  const initial = parseGitStatus('# branch.oid (initial)\0# branch.head main\0');
  assert.equal(initial.head, null);
  assert.equal(initial.branch, 'main');

  const recreated = parseGitStatus(`1 D. ${FIELDS} a.ts\0? a.ts\0`);
  assert.deepEqual(recreated.files, [{ path: 'a.ts', kind: 'modified' }]);
});

test('parseGitLog marks the commits that are not pushed', () => {
  const log = 'full1\x1f1111\x1f2026-01-02T00:00:00Z\x1fSecond\0full0\x1f0000\x1f2026-01-01T00:00:00Z\x1fFirst\0';
  assert.deepEqual(parseGitLog(log, new Set(['full1'])), [
    { hash: '1111', date: '2026-01-02T00:00:00Z', subject: 'Second', unpushed: true },
    { hash: '0000', date: '2026-01-01T00:00:00Z', subject: 'First', unpushed: false },
  ]);
  assert.deepEqual(parseGitLog('', new Set()), []);
});

test('reads uncommitted and unpushed work of a real repository', async () => {
  const root = await makeRepo();
  const remote = await makeDir();
  git(remote, 'init', '-q', '--bare');
  await commit(root, 'a.txt', 'First');
  git(root, 'remote', 'add', 'origin', remote);
  git(root, 'push', '-q', '-u', 'origin', 'main');
  await commit(root, 'b.txt', 'Second');
  await writeFile(join(root, 'a.txt'), 'changed\n');
  await mkdir(join(root, 'sub dir'));
  await writeFile(join(root, 'sub dir', '日本語 メモ.md'), 'new\n');
  git(root, 'mv', 'b.txt', 'c.txt');

  const status = await readRepo(root);

  assert.equal(status.root, root);
  assert.equal(status.branch, 'main');
  assert.equal(status.upstream, 'origin/main');
  assert.equal(status.ahead, 1);
  assert.equal(status.behind, 0);
  assert.deepEqual(status.commits.map((entry) => [entry.subject, entry.unpushed]), [['Second', true], ['First', false]]);
  assert.equal(status.head, status.commits[0]!.hash);
  assert.deepEqual(
    status.files.map((file) => `${file.kind} ${file.path}`).sort(),
    ['modified a.txt', 'renamed c.txt', 'untracked sub dir/日本語 メモ.md']
  );
  assert.equal(status.fileCount, 3);
});

test('reads a repository without commits, a detached HEAD, and a project in a subdirectory', async () => {
  const root = await makeRepo();
  await mkdir(join(root, 'project'));
  await writeFile(join(root, 'project', 'x.txt'), 'x');

  const initial = await readRepo(join(root, 'project'));
  assert.equal(initial.root, root);
  assert.equal(initial.branch, 'main');
  assert.deepEqual(initial.commits, []);
  assert.deepEqual(initial.files, [{ path: 'project/x.txt', kind: 'untracked' }]);

  await commit(root, 'a.txt', 'First');
  git(root, 'checkout', '-q', '--detach');
  const detached = await readRepo(root);
  assert.equal(detached.branch, null);
  assert.ok(detached.head);
  assert.deepEqual(detached.commits.map((entry) => entry.unpushed), [false]);
});

test('lists at most 200 files with the full count', async () => {
  const root = await makeRepo();
  await Promise.all(Array.from({ length: 210 }, (_, index) => writeFile(join(root, `f${index}`), '')));

  const status = await readRepo(root);
  assert.equal(status.files.length, 200);
  assert.equal(status.fileCount, 210);
});

test('reading leaves the index untouched even while it is locked', async () => {
  const root = await makeRepo();
  await commit(root, 'a.txt', 'First');
  // A rewrite with equal content makes a plain `git status` refresh the index.
  await writeFile(join(root, 'a.txt'), 'First\n');
  const before = await readFile(join(root, '.git', 'index'));
  await writeFile(join(root, '.git', 'index.lock'), '');

  await readRepo(root);
  assert.deepEqual(await readFile(join(root, '.git', 'index')), before);

  await rename(join(root, '.git', 'index.lock'), join(root, '.git', 'unlocked'));
  await readRepo(root);
  assert.deepEqual(await readFile(join(root, '.git', 'index')), before);
});

test('a directory outside any repository has none', async () => {
  assert.deepEqual(await createGitStatusReader().read(await makeDir()), { kind: 'none' });
});

test('missing Git is none, and a timeout or other failure is unavailable', async () => {
  const failing = (error: Partial<ExecFileException>, stderr = ''): GitExec => (_file, _args, _options, callback) => {
    callback(Object.assign(new Error('failed'), error) as ExecFileException, '', stderr);
  };
  const read = (exec: GitExec) => createGitStatusReader({ exec }).read('/p');

  assert.deepEqual(await read(failing({ code: 'ENOENT' })), { kind: 'none' });
  assert.deepEqual(await read(failing({ code: 128 }, 'fatal: not a git repository')), { kind: 'none' });
  assert.deepEqual(await read(failing({ killed: true, signal: 'SIGTERM' })), { kind: 'unavailable' });
  assert.deepEqual(await read(failing({ code: 128 }, 'fatal: detected dubious ownership')), { kind: 'unavailable' });
});

test('every call is read-only, has a time limit, and simultaneous reads share a run', async () => {
  const root = await makeRepo();
  await commit(root, 'a.txt', 'First');
  const calls: Array<{ args: readonly string[]; timeout?: number }> = [];
  const exec: GitExec = (file, args, options, callback) => {
    calls.push({ args, timeout: options.timeout });
    return execFile(file, [...args], options, callback);
  };
  const reader = createGitStatusReader({ exec });

  const [first, second] = await Promise.all([reader.read(root), reader.read(root)]);

  assert.equal(first, second);
  assert.equal(calls.filter((call) => call.args.includes('status')).length, 1);
  for (const call of calls) {
    assert.equal(call.args[0], '--no-optional-locks');
    assert.ok(call.args.includes('core.fsmonitor=false'));
    assert.equal(call.timeout, 5_000);
  }
  // A finished run is not reused.
  await writeFile(join(root, 'b.txt'), '');
  const third = await reader.read(root);
  assert.equal(third.kind === 'repository' && third.fileCount, 1);
});

test('parseGitWorktrees reads branches, detached and unborn heads, locks, and prunable entries', () => {
  const stdout = [
    'worktree /repo', 'HEAD 1234567890abcdef', 'branch refs/heads/main', '',
    'worktree /repo/../app feature', 'HEAD abcdef1234567890', 'branch refs/heads/feature/x', 'locked', '',
    'worktree /tmp/detached', 'HEAD fedcba9876543210', 'detached', 'locked reason with spaces', '',
    'worktree /tmp/gone', 'HEAD 0000000000000000000000000000000000000000', 'branch refs/heads/new', 'prunable gitdir file points to non-existent location', '',
    'worktree /srv/bare.git', 'bare', '',
    '',
  ].join('\0');

  // Paths come back resolved for the platform (a drive letter on Windows).
  assert.deepEqual(parseGitWorktrees(stdout, resolve('/repo')), [
    { path: resolve('/repo'), branch: 'main', head: '1234567', current: true, locked: false, prunable: false },
    { path: resolve('/app feature'), branch: 'feature/x', head: 'abcdef1', current: false, locked: true, prunable: false },
    { path: resolve('/tmp/detached'), branch: null, head: 'fedcba9', current: false, locked: true, prunable: false },
    { path: resolve('/tmp/gone'), branch: 'new', head: null, current: false, locked: false, prunable: true },
  ]);
  assert.deepEqual(parseGitWorktrees('', resolve('/repo')), []);
});

test('a repository with a linked worktree lists both, marking the one holding the project', async () => {
  const root = await makeRepo();
  await commit(root, 'a.txt', 'First');
  const other = join(await makeDir(), 'feature tree');
  git(root, 'worktree', 'add', '-q', '-b', 'feature', other);
  git(root, 'worktree', 'lock', other);

  const fromMain = await readRepo(root);
  assert.deepEqual(
    fromMain.worktrees.map(({ path, branch, current, locked }) => ({ path, branch, current, locked })),
    [
      { path: root, branch: 'main', current: true, locked: false },
      { path: other, branch: 'feature', current: false, locked: true },
    ],
  );

  // Read from the linked worktree, that one holds the project.
  const fromFeature = await readRepo(other);
  assert.deepEqual(fromFeature.worktrees.map((worktree) => worktree.current), [false, true]);
  git(root, 'worktree', 'unlock', other);
});

test('a failing worktree list leaves the rest of the Git state', async () => {
  const root = await makeRepo();
  await commit(root, 'a.txt', 'First');
  const exec: GitExec = (file, args, options, callback) => {
    if (args.includes('worktree')) {
      callback(Object.assign(new Error('failed'), { code: 129 }) as ExecFileException, '', 'error: unknown option');
      return undefined;
    }
    return execFile(file, [...args], options, callback);
  };
  const status = await createGitStatusReader({ exec }).read(root);
  assert.equal(status.kind, 'repository');
  if (status.kind === 'repository') {
    assert.equal(status.branch, 'main');
    assert.deepEqual(status.worktrees, []);
  }
});
