import { existsSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';

import type { GitWorktree, WorktreeStoreCheckout } from '../shared/types.js';

/** Where `openspec store bind` records a dedicated Store checkout (OpenSpec 2.4.0+). */
const BINDING_FILE = join('openspec', '.local', 'store-checkout.yaml');

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

async function canonical(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch {
    return resolve(path);
  }
}

/**
 * Read one project folder's binding the way the CLI judges it, from the file
 * alone: it must name the declared Store and this folder, and its checkout
 * must exist. Whether that checkout is a healthy Store is left to OpenSpec.
 */
export async function readStoreCheckoutBinding(projectDir: string, storeId: string): Promise<WorktreeStoreCheckout> {
  let content: string;
  try {
    content = await readFile(join(projectDir, BINDING_FILE), 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === 'ENOENT' || code === 'ENOTDIR' ? { state: 'unbound' } : { state: 'invalid', reason: 'unreadable' };
  }

  let raw: unknown;
  try {
    raw = parseYaml(content);
  } catch {
    return { state: 'invalid', reason: 'unreadable' };
  }
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const store = nonEmptyString(record.store);
  const path = nonEmptyString(record.path);
  const project = nonEmptyString(record.project);
  if (!store || !path || !project) return { state: 'invalid', reason: 'unreadable' };
  if (store !== storeId) return { state: 'invalid', reason: 'other-store' };
  // The CLI compares against the canonical project directory.
  if (project !== (await canonical(projectDir))) return { state: 'invalid', reason: 'other-folder' };
  if (!existsSync(path)) return { state: 'invalid', reason: 'missing-checkout' };
  return { state: 'bound', path };
}

/**
 * Attach each worktree's dedicated Store checkout binding. The project folder
 * sits at the same place inside every worktree; a prunable worktree has no
 * folder to read, so it gets none.
 */
export async function readWorktreeBindings(
  worktrees: readonly GitWorktree[],
  options: { repoRoot: string; projectRoot: string; storeId: string },
): Promise<GitWorktree[]> {
  const inside = relative(await canonical(options.repoRoot), await canonical(options.projectRoot));
  return Promise.all(
    worktrees.map(async (worktree) =>
      worktree.prunable
        ? worktree
        : { ...worktree, storeCheckout: await readStoreCheckoutBinding(join(worktree.path, inside), options.storeId) },
    ),
  );
}
