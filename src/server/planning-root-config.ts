import type { ExecFileException } from 'child_process';
import { join } from 'path';
import { parseProject } from '../parser/project.js';
import { execOpenSpec } from './openspec-cli.js';
import type { PlanningRootConfigResult } from '../shared/types.js';

const PLANNING_ROOT_TIMEOUT_MS = 15_000;

type ExecLike = (
  args: readonly string[],
  options: { cwd?: string; timeout?: number },
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
) => unknown;

type PlanningRoot =
  | { kind: 'root'; path: string; storeId: string | null }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'unavailable' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/** Read the planning root out of `openspec context --json`, or the first error it reports. */
export function normalizePlanningRootOutput(stdout: string): PlanningRoot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return { kind: 'unavailable' };
  }
  if (!isRecord(parsed)) return { kind: 'unavailable' };

  if (isRecord(parsed.root)) {
    const path = nonEmptyString(parsed.root.path);
    return path ? { kind: 'root', path, storeId: nonEmptyString(parsed.root.store_id) } : { kind: 'unavailable' };
  }
  if (Array.isArray(parsed.status)) {
    for (const item of parsed.status) {
      if (!isRecord(item) || item.severity !== 'error') continue;
      const code = nonEmptyString(item.code);
      const message = nonEmptyString(item.message);
      if (code && message) return { kind: 'error', code, message };
    }
  }
  return { kind: 'unavailable' };
}

/**
 * Where a pointer project plans and what that root's config says. Read-only:
 * `openspec context` never writes, and the config is only parsed.
 */
export async function readPlanningRootConfig(
  projectRoot: string,
  exec: ExecLike = execOpenSpec,
): Promise<PlanningRootConfigResult> {
  const stdout = await new Promise<string | null>((resolve) => {
    try {
      exec(['context', '--json'], { cwd: projectRoot, timeout: PLANNING_ROOT_TIMEOUT_MS }, (error, out) => {
        if (error && error.code === 'ENOENT') {
          resolve(null);
          return;
        }
        // A root the CLI cannot resolve exits non-zero with its reason on stdout.
        resolve(out ?? '');
      });
    } catch {
      resolve(null);
    }
  });
  if (stdout === null) return { status: 'unavailable' };

  const root = normalizePlanningRootOutput(stdout);
  if (root.kind === 'error') return { status: 'error', code: root.code, message: root.message };
  if (root.kind !== 'root') return { status: 'unavailable' };

  const parsed = await parseProject(join(root.path, 'openspec'));
  const planningContext = parsed.data?.planningContext;
  if (planningContext?.status === 'parsed') {
    return { status: 'ok', storeId: root.storeId, rootPath: root.path, planningContext };
  }
  if (planningContext?.status === 'invalid') {
    return {
      status: 'error',
      code: 'store_config_invalid',
      message: planningContext.parseErrors[0] ?? 'The Store config.yaml cannot be parsed.',
    };
  }
  return { status: 'unavailable' };
}
