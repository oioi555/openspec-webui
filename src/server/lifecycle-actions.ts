import { join } from 'path';
import type { ExecFileException } from 'child_process';
import { execOpenSpec } from './openspec-cli.js';
import { readConfigKeyLine, resolveRootConfigPath } from '../parser/config-yaml.js';
import type {
  LifecycleAction,
  LifecycleActionsResult,
  LifecycleHookActions,
  PresetLifecycle,
  PresetProblemDetail,
} from '../shared/types.js';

const LIFECYCLE_TIMEOUT_MS = 15_000;

type ExecLike = (
  args: readonly string[],
  options: { cwd?: string; timeout?: number },
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
) => unknown;

/** Normalized CLI output, before the config file path and line are attached. */
export type LifecycleActionsOutput =
  | { status: 'ok'; root: string | null; hooks: LifecycleHookActions[]; presets: PresetLifecycle[] }
  | { status: 'invalid'; root: string | null; issues: string[] }
  | ({ status: 'preset-error'; root: string | null } & PresetProblemDetail)
  | { status: 'unavailable' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function rootPath(value: Record<string, unknown>): string | null {
  return isRecord(value.root) ? nonEmptyString(value.root.path) : null;
}

function normalizeHooks(entries: unknown[]): LifecycleHookActions[] {
  const hooks: LifecycleHookActions[] = [];
  for (const entry of entries) {
    if (!isRecord(entry) || !nonEmptyString(entry.hook) || !Array.isArray(entry.actions)) continue;
    const actions = entry.actions.flatMap((action): LifecycleAction[] => {
      if (!isRecord(action)) return [];
      const id = nonEmptyString(action.id);
      const instructions = typeof action.instructions === 'string' ? action.instructions : null;
      if (!id || instructions === null || (action.mode !== 'auto' && action.mode !== 'suggest')) return [];
      const description = nonEmptyString(action.description);
      return [{
        id,
        mode: action.mode,
        title: nonEmptyString(action.title) ?? id,
        ...(description ? { description } : {}),
        instructions,
      }];
    });
    hooks.push({ hook: entry.hook as string, actions });
  }
  return hooks;
}

function joinFixes(fixes: string[]): string | null {
  const unique = [...new Set(fixes)];
  return unique.length > 0 ? unique.join('\n') : null;
}

/** One `presets[]` entry (OpenSpec 2.4.0+): `{ name, hooks }` or `{ name, error: { issues, fix } }`. */
function normalizePresetLifecycle(entry: unknown): PresetLifecycle[] {
  if (!isRecord(entry)) return [];
  const name = nonEmptyString(entry.name);
  if (!name) return [];
  if (isRecord(entry.error)) {
    const issues = Array.isArray(entry.error.issues)
      ? entry.error.issues.flatMap((issue) => (nonEmptyString(issue) ? [issue as string] : []))
      : [];
    const fix = nonEmptyString(entry.error.fix);
    return [{ name, error: { issues, fix } }];
  }
  return Array.isArray(entry.hooks) ? [{ name, hooks: normalizeHooks(entry.hooks) }] : [];
}

/**
 * Normalize `openspec lifecycle actions --json` output (OpenSpec 2.3.0+).
 * Linked presets' actions come in `presets[]` (2.4.0+); a failure whose codes
 * all start with `preset_` is a preset problem, not an invalid lifecycle
 * config. Unknown shapes, including the plain-text error of a CLI without the
 * `lifecycle` command, become `unavailable`.
 */
export function normalizeLifecycleActionsOutput(stdout: string): LifecycleActionsOutput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return { status: 'unavailable' };
  }
  if (!isRecord(parsed)) {
    return { status: 'unavailable' };
  }

  if (Array.isArray(parsed.hooks)) {
    const presets = Array.isArray(parsed.presets) ? parsed.presets.flatMap(normalizePresetLifecycle) : [];
    return { status: 'ok', root: rootPath(parsed), hooks: normalizeHooks(parsed.hooks), presets };
  }

  if (Array.isArray(parsed.status)) {
    const issues = parsed.status.flatMap((item) => {
      if (!isRecord(item)) return [];
      const message = nonEmptyString(item.message);
      return message ? [message] : [];
    });
    if (issues.length > 0) {
      const codes = parsed.status.map((item) => (isRecord(item) ? item.code : undefined));
      if (codes.every((code) => typeof code === 'string' && code.startsWith('preset_'))) {
        const fixes = parsed.status.flatMap((item) => {
          const fix = isRecord(item) ? nonEmptyString(item.fix) : null;
          return fix ? [fix] : [];
        });
        return { status: 'preset-error', root: rootPath(parsed), issues, fix: joinFixes(fixes) };
      }
      return { status: 'invalid', root: rootPath(parsed), issues };
    }
  }

  return { status: 'unavailable' };
}

/**
 * Read the lifecycle actions the CLI resolves for a project root and attach
 * the config file and `lifecycle:` line they come from (the Store's config
 * when the project points to one).
 */
export async function readLifecycleActions(
  projectRoot: string,
  exec: ExecLike = execOpenSpec,
): Promise<LifecycleActionsResult> {
  const stdout = await new Promise<string | null>((resolve) => {
    try {
      exec(['lifecycle', 'actions', '--json'], { cwd: projectRoot, timeout: LIFECYCLE_TIMEOUT_MS }, (error, out) => {
        if (error && error.code === 'ENOENT') {
          resolve(null);
          return;
        }
        resolve(out ?? '');
      });
    } catch {
      resolve(null);
    }
  });
  if (stdout === null) {
    return { status: 'unavailable' };
  }

  const output = normalizeLifecycleActionsOutput(stdout);
  if (output.status === 'unavailable') {
    return output;
  }

  const root = output.root ?? projectRoot;
  const configPath = (await resolveRootConfigPath(root)) ?? join(root, 'openspec', 'config.yaml');
  const line = await readConfigKeyLine(configPath, output.status === 'preset-error' ? 'presets' : 'lifecycle');

  switch (output.status) {
    case 'ok':
      return { status: 'ok', configPath, line, hooks: output.hooks, presets: output.presets };
    case 'preset-error':
      return { status: 'preset-error', configPath, line, issues: output.issues, fix: output.fix };
    default:
      return { status: 'invalid', configPath, line, issues: output.issues };
  }
}
