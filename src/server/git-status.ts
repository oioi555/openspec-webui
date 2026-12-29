import type { ExecFileException, ExecFileOptions } from 'node:child_process';
import { resolve as resolvePath } from 'node:path';

import type { GitChangeKind, GitCommit, GitFileChange, GitStatusResponse, GitWorktree } from '../shared/types.js';
import { launchCommand } from './launch-command.js';

export const GIT_TIMEOUT_MS = 5_000;
export const GIT_FILE_LIMIT = 200;
export const GIT_COMMIT_LIMIT = 5;
export const GIT_WORKTREE_LIMIT = 50;
const GIT_MAX_BUFFER = 32 * 1024 * 1024;
/** Enough to cover the shown commits when telling which are not pushed. */
const UNPUSHED_LOOKUP_LIMIT = 50;

/**
 * Every call only reads: no optional locks, so a refresh can never make a
 * commit running elsewhere fail, and no file system monitor, so a refresh
 * never starts a hook the repository configures for it.
 */
const READ_ONLY_ARGS = ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-c', 'i18n.logOutputEncoding=UTF-8'];

export type GitExec = (
  file: string,
  args: readonly string[],
  options: ExecFileOptions & { encoding: 'utf8' },
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void
) => unknown;

export interface GitStatusReader {
  read(projectRoot: string): Promise<GitStatusResponse>;
}

interface ParsedStatus {
  branch: string | null;
  head: string | null;
  upstream: string | null;
  ahead: number | null;
  behind: number | null;
  files: GitFileChange[];
}

function changeKind(xy: string): GitChangeKind {
  if (xy.includes('D')) return 'deleted';
  if (xy.includes('A') || xy.includes('C')) return 'added';
  if (xy.includes('R')) return 'renamed';
  return 'modified';
}

/** The text after the first `count` space-separated fields; paths may hold spaces. */
function afterFields(entry: string, count: number): string {
  let index = 0;
  for (let field = 0; field < count; field += 1) {
    index = entry.indexOf(' ', index) + 1;
  }
  return entry.slice(index);
}

/** Parse `git status --porcelain=v2 --branch -z`. */
export function parseGitStatus(stdout: string): ParsedStatus {
  const status: ParsedStatus = { branch: null, head: null, upstream: null, ahead: null, behind: null, files: [] };
  const files = new Map<string, GitChangeKind>();
  const entries = stdout.split('\0');

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index]!;
    switch (entry[0]) {
      case '#': {
        const [, key, ...rest] = entry.split(' ');
        const value = rest.join(' ');
        if (key === 'branch.oid') {
          status.head = value === '(initial)' ? null : value;
        } else if (key === 'branch.head') {
          status.branch = value === '(detached)' ? null : value;
        } else if (key === 'branch.upstream') {
          status.upstream = value;
        } else if (key === 'branch.ab') {
          const counts = value.match(/^\+(\d+) -(\d+)$/);
          if (counts) {
            status.ahead = Number(counts[1]);
            status.behind = Number(counts[2]);
          }
        }
        break;
      }
      case '1':
        files.set(afterFields(entry, 8), changeKind(entry.slice(2, 4)));
        break;
      case '2':
        files.set(afterFields(entry, 9), changeKind(entry.slice(2, 4)));
        // The original path follows as an entry of its own.
        index += 1;
        break;
      case 'u':
        files.set(afterFields(entry, 10), 'conflicted');
        break;
      case '?': {
        // A staged deletion whose file was recreated is listed twice.
        const path = entry.slice(2);
        files.set(path, files.has(path) ? 'modified' : 'untracked');
        break;
      }
    }
  }

  status.files = [...files].map(([path, kind]) => ({ path, kind }));
  return status;
}

/** Parse `git log -z --format=%H%x1f%h%x1f%cI%x1f%s`. */
export function parseGitLog(stdout: string, unpushed: ReadonlySet<string>): GitCommit[] {
  return stdout
    .split('\0')
    .filter((record) => record.length > 0)
    .map((record) => {
      const [oid = '', hash = '', date = '', ...subject] = record.split('\x1f');
      return { hash, date, subject: subject.join('\x1f'), unpushed: unpushed.has(oid) };
    });
}

/**
 * Parse `git worktree list --porcelain -z`: NUL-separated fields, each record
 * ended by an empty field. Bare entries are left out; `current` marks the
 * worktree at `root`.
 */
export function parseGitWorktrees(stdout: string, root: string): GitWorktree[] {
  const worktrees: GitWorktree[] = [];
  let record: string[] = [];
  const flush = () => {
    const pathField = record.find((field) => field.startsWith('worktree '));
    if (pathField && !record.includes('bare')) {
      const path = resolvePath(pathField.slice('worktree '.length));
      const head = record.find((field) => field.startsWith('HEAD '))?.slice('HEAD '.length) ?? null;
      const branchRef = record.find((field) => field.startsWith('branch '))?.slice('branch '.length) ?? null;
      worktrees.push({
        path,
        branch: branchRef ? branchRef.replace(/^refs\/heads\//, '') : null,
        // An unborn branch reports an all-zero HEAD.
        head: head && !/^0+$/.test(head) ? head.slice(0, 7) : null,
        current: path === root,
        locked: record.some((field) => field === 'locked' || field.startsWith('locked ')),
        prunable: record.some((field) => field === 'prunable' || field.startsWith('prunable ')),
      });
    }
    record = [];
  };
  for (const field of stdout.split('\0')) {
    if (field === '') {
      flush();
    } else {
      record.push(field);
    }
  }
  flush();
  return worktrees.slice(0, GIT_WORKTREE_LIMIT);
}

class GitError extends Error {
  constructor(readonly kind: 'none' | 'unavailable') {
    super(`Git state: ${kind}`);
  }
}

function gitEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0' };
  // Inherited when the server is started from a Git hook; they would redirect
  // every call to that hook's repository.
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  return env;
}

export function createGitStatusReader(
  options: { exec?: GitExec; timeoutMs?: number } = {}
): GitStatusReader {
  const exec = options.exec ?? launchCommand;
  const timeout = options.timeoutMs ?? GIT_TIMEOUT_MS;
  const running = new Map<string, Promise<GitStatusResponse>>();

  function git(cwd: string, args: readonly string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      exec(
        'git',
        [...READ_ONLY_ARGS, ...args],
        { cwd, timeout, maxBuffer: GIT_MAX_BUFFER, encoding: 'utf8', windowsHide: true, env: gitEnv() },
        (error, stdout, stderr) => {
          if (!error) {
            resolve(stdout);
            return;
          }
          const none = error.code === 'ENOENT' || /not a git repository/i.test(stderr);
          reject(new GitError(none ? 'none' : 'unavailable'));
        }
      );
    });
  }

  async function readUnpushed(root: string): Promise<Set<string>> {
    try {
      const stdout = await git(root, ['rev-list', `--max-count=${UNPUSHED_LOOKUP_LIMIT}`, '@{upstream}..HEAD', '--']);
      return new Set(stdout.split('\n').filter(Boolean));
    } catch {
      // For example the upstream branch was deleted.
      return new Set();
    }
  }

  async function readRepository(projectRoot: string): Promise<GitStatusResponse> {
    // Git prints forward slashes on Windows; resolve() restores native ones.
    const root = resolvePath((await git(projectRoot, ['rev-parse', '--show-toplevel'])).replace(/\r?\n$/, ''));
    const [statusOutput, worktrees] = await Promise.all([
      git(root, ['status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all']),
      // The list is extra: without it the rest of the state still stands.
      git(root, ['worktree', 'list', '--porcelain', '-z'])
        .then((stdout) => parseGitWorktrees(stdout, root))
        .catch((): GitWorktree[] => []),
    ]);
    const status = parseGitStatus(statusOutput);

    let commits: GitCommit[] = [];
    if (status.head) {
      const [log, unpushed] = await Promise.all([
        git(root, ['log', '-z', `--max-count=${GIT_COMMIT_LIMIT}`, '--no-show-signature', '--format=%H%x1f%h%x1f%cI%x1f%s', '--']),
        status.ahead ? readUnpushed(root) : new Set<string>(),
      ]);
      commits = parseGitLog(log, unpushed);
    }

    return {
      kind: 'repository',
      root,
      branch: status.branch,
      head: commits[0]?.hash ?? null,
      upstream: status.upstream,
      ahead: status.ahead,
      behind: status.behind,
      commits,
      files: status.files.slice(0, GIT_FILE_LIMIT),
      fileCount: status.files.length,
      worktrees,
    };
  }

  return {
    read(projectRoot) {
      let current = running.get(projectRoot);
      if (!current) {
        current = readRepository(projectRoot)
          .catch((error): GitStatusResponse => ({ kind: error instanceof GitError ? error.kind : 'unavailable' }))
          .finally(() => running.delete(projectRoot));
        running.set(projectRoot, current);
      }
      return current;
    },
  };
}
