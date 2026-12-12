import type { ExecFileException } from 'child_process';
import { execOpenSpec } from './openspec-cli.js';
import type { StoreCheckoutResult } from '../shared/types.js';

const STORE_CHECKOUT_TIMEOUT_MS = 15_000;

type ExecLike = (
  args: readonly string[],
  options: { cwd?: string; timeout?: number },
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
) => unknown;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/**
 * Normalize `openspec context --json` output for a dedicated store checkout.
 * A root with a `binding` is `bound`; a null root with an error status entry is
 * `error`. A root without a binding did not resolve through a dedicated
 * checkout, so it is `unavailable`, like anything that is not this shape.
 */
export function normalizeStoreCheckoutOutput(stdout: string): StoreCheckoutResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return { kind: 'unavailable' };
  }
  if (!isRecord(parsed)) {
    return { kind: 'unavailable' };
  }

  if (isRecord(parsed.root)) {
    const path = nonEmptyString(parsed.root.path);
    const binding = nonEmptyString(parsed.root.binding);
    if (path && binding) {
      return { kind: 'bound', storeId: nonEmptyString(parsed.root.store_id), path, binding };
    }
    return { kind: 'unavailable' };
  }

  if (Array.isArray(parsed.status)) {
    for (const item of parsed.status) {
      if (!isRecord(item) || item.severity !== 'error') continue;
      const code = nonEmptyString(item.code);
      const message = nonEmptyString(item.message);
      if (code && message) {
        return { kind: 'error', code, message };
      }
    }
  }

  return { kind: 'unavailable' };
}

/**
 * Ask the CLI where a project's dedicated store checkout resolves. Read-only:
 * `openspec context` never writes, and the WebUI never binds or unbinds.
 */
export async function readStoreCheckout(
  projectRoot: string,
  exec: ExecLike = execOpenSpec,
): Promise<StoreCheckoutResult> {
  const stdout = await new Promise<string | null>((resolve) => {
    try {
      exec(['context', '--json'], { cwd: projectRoot, timeout: STORE_CHECKOUT_TIMEOUT_MS }, (error, out) => {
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
  return stdout === null ? { kind: 'unavailable' } : normalizeStoreCheckoutOutput(stdout);
}
