import { access, readdir, stat } from 'fs/promises';
import { dirname, join } from 'path';

/** How long a listing waits for the `openspec/` checks before it is returned. */
export const FOLDER_CHECK_LIMIT_MS = 1000;

/**
 * Unfinished checks allowed at once, across all listings. Node handles file
 * access on four threads by default, so a few hanging network folders could
 * otherwise stop every other file access of the server.
 */
export const MAX_UNFINISHED_CHECKS = 2;

export interface DirectoryListing {
  path: string;
  parent: string | null;
  dirs: Array<{ name: string; path: string; hasOpenSpec: boolean }>;
  error?: string;
}

/** Resolves to the given folders that were found to contain `openspec/` in time. */
export type OpenSpecFolderFinder = (folders: readonly string[]) => Promise<Set<string>>;

async function containsOpenSpec(folder: string): Promise<boolean> {
  try {
    await access(join(folder, 'openspec'));
    return true;
  } catch {
    return false;
  }
}

export function createOpenSpecFolderFinder(
  check: (folder: string) => Promise<boolean> = containsOpenSpec,
  limitMs = FOLDER_CHECK_LIMIT_MS,
): OpenSpecFolderFinder {
  const unfinished = new Map<string, Promise<boolean>>();

  function startCheck(folder: string): Promise<boolean> {
    const result = check(folder)
      .catch(() => false)
      .finally(() => unfinished.delete(folder));
    unfinished.set(folder, result);
    return result;
  }

  return async function findOpenSpecFolders(folders) {
    const found = new Set<string>();
    const checks: Promise<void>[] = [];
    let expired = false;
    let timer: NodeJS.Timeout | undefined;
    const limit = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        expired = true;
        resolve();
      }, limitMs);
    });

    for (const folder of folders) {
      while (!expired && !unfinished.has(folder) && unfinished.size >= MAX_UNFINISHED_CHECKS) {
        await Promise.race([limit, ...unfinished.values()]);
      }
      if (expired) break;
      checks.push(
        (unfinished.get(folder) ?? startCheck(folder)).then((hasOpenSpec) => {
          if (hasOpenSpec) found.add(folder);
        }),
      );
    }

    await Promise.race([limit, Promise.all(checks)]);
    clearTimeout(timer);
    return found;
  };
}

const findOpenSpecFolders = createOpenSpecFolderFinder();

/** List the visible subdirectories of a folder, marking those that contain `openspec/`. */
export async function listDirectory(
  path: string,
  findFolders: OpenSpecFolderFinder = findOpenSpecFolders,
): Promise<DirectoryListing> {
  const failed = (error: string): DirectoryListing => ({ path, parent: null, dirs: [], error });

  const info = await stat(path).catch(() => null);
  if (!info) return failed('Directory not found');
  if (!info.isDirectory()) return failed('Not a directory');

  const entries = await readdir(path, { withFileTypes: true }).catch(() => null);
  if (!entries) return failed('Permission denied');

  const folders = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => ({ name: entry.name, path: join(path, entry.name) }));
  const withOpenSpec = await findFolders(folders.map((folder) => folder.path));

  const parent = dirname(path);
  return {
    path,
    parent: parent === path ? null : parent,
    dirs: folders.map((folder) => ({ ...folder, hasOpenSpec: withOpenSpec.has(folder.path) })),
  };
}
