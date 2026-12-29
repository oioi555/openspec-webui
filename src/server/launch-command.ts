import { execFile } from 'node:child_process';
import type { ExecFileException, ExecFileOptions } from 'node:child_process';
import { access } from 'node:fs/promises';

export type CommandLauncher = (
  file: string,
  args: readonly string[],
  options: ExecFileOptions,
  callback: (error: ExecFileException | null, stdout: string, stderr: string) => void,
) => void;

/**
 * `execFile` for commands that run in a project folder. Node stops everything
 * else until a new process has entered its working folder, so on a slow drive
 * one command would freeze the server. Waiting for the folder first keeps the
 * server running, and the drive then answers the start from its cache.
 */
export function createCommandLauncher(
  waitForFolder: (folder: NonNullable<ExecFileOptions['cwd']>) => Promise<unknown> = (folder) => access(folder),
  exec: CommandLauncher = execFile as CommandLauncher,
): CommandLauncher {
  return (file, args, options, callback) => {
    if (options.cwd === undefined) {
      exec(file, args, options, callback);
      return;
    }
    void waitForFolder(options.cwd)
      // A missing folder is reported by the start itself, as an ordinary command error.
      .catch(() => {})
      .then(() => exec(file, args, options, callback))
      .catch((error: ExecFileException) => callback(error, '', ''));
  };
}

export const launchCommand = createCommandLauncher();
