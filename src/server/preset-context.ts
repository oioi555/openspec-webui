import type { ExecFileException } from 'child_process';
import { execOpenSpec } from './openspec-cli.js';
import type { PresetContextResult } from '../shared/types.js';

const PRESET_CONTEXT_TIMEOUT_MS = 15_000;

type ExecLike = (
  args: readonly string[],
  options: { cwd?: string; timeout?: number },
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
) => unknown;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Normalize `openspec instructions create --json` output (OpenSpec 2.4.0+):
 * `preset` names the default preset, and `context` is the context new changes
 * get, the default preset's merged before the project's. Output without a
 * `root` (a CLI before `instructions create`) or with a failing `status` (such
 * as a preset collection missing) is unavailable.
 */
export function normalizePresetContextOutput(stdout: string): PresetContextResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return { status: 'unavailable' };
  }
  if (!isRecord(parsed) || !isRecord(parsed.root) || (Array.isArray(parsed.status) && parsed.status.length > 0)) {
    return { status: 'unavailable' };
  }
  const preset = typeof parsed.preset === 'string' && parsed.preset.trim() !== '' ? parsed.preset : null;
  const context = typeof parsed.context === 'string' ? parsed.context : '';
  return { status: 'ok', preset, context };
}

/** Read the context new changes get in a project, with the default preset's merged in. Read-only. */
export async function readPresetContext(
  projectRoot: string,
  exec: ExecLike = execOpenSpec,
): Promise<PresetContextResult> {
  const stdout = await new Promise<string | null>((resolve) => {
    try {
      exec(['instructions', 'create', '--json'], { cwd: projectRoot, timeout: PRESET_CONTEXT_TIMEOUT_MS }, (error, out) => {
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
  return stdout === null ? { status: 'unavailable' } : normalizePresetContextOutput(stdout);
}
