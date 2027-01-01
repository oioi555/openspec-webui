import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createServer as createTcpServer } from 'node:net';
import { afterEach, beforeEach, test } from 'node:test';
import { chmod, cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
// Use the `ws` client rather than the global WebSocket so the tests do not
// depend on the runtime's built-in client.
import { WebSocket } from 'ws';

import { createServer } from './index.js';
import { createVersionSnapshotService, type VersionSnapshotService } from './version-status.js';

const WS_OPEN = 1;

const tempDirs: string[] = [];
const originalCwd = process.cwd();
const originalEnv = {
  XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME,
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  USERPROFILE: process.env.USERPROFILE,
};

function restoreEnv(name: keyof typeof originalEnv): void {
  const value = originalEnv[name];
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

beforeEach(async () => {
  // Never read the user's real project registry or spawn their real CLI:
  // every test starts with an empty config home and a PATH whose only
  // `openspec` is a stub that fails. Tests that need a CLI install the fake.
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-default-config-');
  process.env.PATH = `${await createMissingOpenSpecBin()}${delimiter}${originalEnv.PATH ?? ''}`;
});

afterEach(async () => {
  process.chdir(originalCwd);
  restoreEnv('XDG_CONFIG_HOME');
  restoreEnv('PATH');
  restoreEnv('HOME');
  restoreEnv('USERPROFILE');
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createTempDir(prefix: string): Promise<string> {
  // The macOS temp dir is a symlink, but process.cwd() returns real paths.
  const dir = await realpath(await mkdtemp(join(tmpdir(), prefix)));
  tempDirs.push(dir);
  return dir;
}

/** Prepend a directory to PATH using the platform's separator. */
function prependPath(dir: string) {
  process.env.PATH = `${dir}${delimiter}${process.env.PATH ?? ''}`;
}

/**
 * Write a fake `openspec` implemented as a Node script. POSIX runs it through
 * its shebang. Windows cannot, so an `openspec.cmd` shim runs it with this
 * Node binary; there is no `openspec.exe`, so the server's direct launch
 * misses and falls back to the `.cmd` shim, as with a real npm install.
 */
async function writeFakeOpenSpec(binDir: string, nodeSource: string) {
  const scriptPath = join(binDir, 'openspec');
  await writeFile(scriptPath, `#!/usr/bin/env node\n${nodeSource}`, 'utf8');
  await chmod(scriptPath, 0o755);
  await writeFile(
    join(binDir, 'openspec.cmd'),
    `@"${process.execPath}" "%~dp0openspec" %*\r\n`,
    'utf8'
  );
}

/** A PATH entry whose `openspec` always fails, shadowing any real CLI. */
async function createMissingOpenSpecBin(): Promise<string> {
  const binDir = await createTempDir('openspec-webui-no-cli-bin-');
  await writeFakeOpenSpec(
    binDir,
    "process.stderr.write('openspec stub: real CLI is not used in tests\\n');\nprocess.exit(127);\n"
  );
  return binDir;
}

function createProjectConfigYaml(name: string, options: { context?: string; schema?: string } = {}) {
  const context = options.context ?? `Description for ${name}.`;
  const schema = options.schema ?? 'default-workflow';
  const indent = (value: string) =>
    value
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');

  return `schema: |\n${indent(schema)}\ncontext: |\n${indent(context)}\nrules:\n  tasks:\n    guidance: Keep ${name} synchronized.\n`;
}

async function createProjectFixture(name: string): Promise<string> {
  const sandbox = await createTempDir('openspec-webui-server-project-');
  const projectRoot = join(sandbox, name);
  await mkdir(projectRoot, { recursive: true });
  await cp(join(originalCwd, 'test-openspec'), join(projectRoot, 'openspec'), { recursive: true });
  await writeFile(
    join(projectRoot, 'openspec', 'config.yaml'),
    createProjectConfigYaml(name),
    'utf8'
  );
  return projectRoot;
}

async function createBrokenProjectFixture(name: string): Promise<string> {
  const projectRoot = await createProjectFixture(name);
  await rm(join(projectRoot, 'openspec', 'changes'), { recursive: true, force: true });
  await writeFile(join(projectRoot, 'openspec', 'changes'), 'not-a-directory', 'utf8');
  return projectRoot;
}

function skillMarkdown(generatedBy: string): string {
  return [
    '---',
    'name: openspec-propose',
    'description: Propose a new change.',
    'metadata:',
    '  author: openspec',
    '  version: "1.0"',
    `  generatedBy: "${generatedBy}"`,
    '---',
    '',
    '# openspec-propose',
    '',
  ].join('\n');
}

/** A version service that never spawns the CLI or hits the npm registry. */
function createStubVersionSnapshotService(): VersionSnapshotService {
  return createVersionSnapshotService({
    autoStart: false,
    deps: {
      getWebUiCurrentVersion: () => '0.1.0',
      fetchLatestPackageVersion: async () => {
        throw new Error('registry disabled in tests');
      },
      readOpenSpecVersion: async () => '1.3.1',
      readOpenSpecInstallInfo: async () => null,
      now: () => new Date('2026-04-29T00:00:00.000Z'),
    },
  });
}

async function createReadyVersionSnapshotService(version = '1.3.1'): Promise<VersionSnapshotService> {
  const service = createVersionSnapshotService({
    autoStart: false,
    deps: {
      getWebUiCurrentVersion: () => '0.1.0',
      fetchLatestPackageVersion: async (packageName: string) =>
        packageName === 'openspec-webui' ? '0.2.0' : '1.4.0',
      readOpenSpecVersion: async () => version,
      now: () => new Date('2026-04-29T00:00:00.000Z'),
    },
  });
  await service.refresh();
  return service;
}

async function writeSkillFile(projectRoot: string, skillDir: string, generatedBy: string): Promise<void> {
  await mkdir(join(projectRoot, skillDir), { recursive: true });
  await writeFile(join(projectRoot, skillDir, 'SKILL.md'), skillMarkdown(generatedBy), 'utf8');
}

async function installFakeOpenSpecCommand(config: {
  readyProjectRoots: Set<string>;
  unavailableProjectRoots?: Set<string>;
  version?: string;
}) {
  const binDir = await createTempDir('openspec-webui-fake-bin-');
  const readyRoots = JSON.stringify([...config.readyProjectRoots]);
  const unavailableRoots = JSON.stringify([...(config.unavailableProjectRoots ?? new Set())]);
  const version = JSON.stringify(config.version ?? '1.3.1');

  await writeFakeOpenSpec(
    binDir,
    `const readyRoots = new Set(${readyRoots});
const unavailableRoots = new Set(${unavailableRoots});
const version = ${version};
const cwd = process.cwd();
const key = process.argv[4];

if (process.argv[2] === 'version') {
  // Behave like a pre-2.x CLI without \`version --json\` support.
  process.stderr.write("error: unknown command 'version'\\n");
  process.exit(1);
}

if (process.argv.includes('--version')) {
  process.stdout.write(version + '\\n');
  process.exit(0);
}

if (process.argv[2] === 'validate') {
  if (process.env.VALIDATE_ARGS_FILE) {
    try { require('fs').appendFileSync(process.env.VALIDATE_ARGS_FILE, JSON.stringify(process.argv.slice(2)) + '\\n'); } catch {}
  }
  process.stdout.write(process.env.VALIDATE_OUTPUT || '{"items":[],"summary":{"totals":{"items":0,"passed":0,"failed":0},"byType":{}},"version":"1.0"}');
  process.exit(Number(process.env.VALIDATE_EXIT_CODE || '0'));
}

if (process.argv[2] === 'update' && process.argv.includes('--dry-run')) {
  const outputs = JSON.parse(process.env.UPDATE_DRY_RUN_OUTPUTS || '{}');
  process.stderr.write('Unable to check if directory exists\\n');
  process.stdout.write('Unable to check if directory exists at ' + cwd + '/.codex/prompts: ENOTDIR\\n');
  process.stdout.write(outputs[cwd] ?? '{"changes":[],"notes":[],"failures":[]}');
  process.exit(0);
}

if (process.argv[2] === 'lifecycle' && process.argv[3] === 'actions') {
  if (!process.env.LIFECYCLE_OUTPUT) {
    // Behave like a pre-2.3 CLI without the \`lifecycle\` command.
    process.stderr.write("error: unknown command 'lifecycle'\\n");
    process.exit(1);
  }
  // Escape the cwd for a JSON string: Windows paths contain backslashes.
  process.stdout.write(process.env.LIFECYCLE_OUTPUT.replaceAll('__CWD__', JSON.stringify(cwd).slice(1, -1)));
  process.exit(Number(process.env.LIFECYCLE_EXIT_CODE || '0'));
}

if (process.argv[2] === 'context' && process.argv.includes('--json') && process.env.CONTEXT_OUTPUT) {
  process.stdout.write(process.env.CONTEXT_OUTPUT.replaceAll('__CWD__', JSON.stringify(cwd).slice(1, -1)));
  process.exit(Number(process.env.CONTEXT_EXIT_CODE || '0'));
}

if (process.argv[2] === 'store' && process.argv[3] === 'list') {
  process.stdout.write(process.env.STORE_LIST_OUTPUT || '{"stores":[],"status":[]}');
  process.exit(Number(process.env.STORE_LIST_EXIT_CODE || '0'));
}

if (unavailableRoots.has(cwd)) {
  process.stderr.write('workflow unavailable');
  process.exit(1);
}

if (!readyRoots.has(cwd)) {
  process.stderr.write('unexpected cwd:' + cwd);
  process.exit(1);
}

if (key === 'profile') {
  process.stdout.write('test-profile\\n');
  process.exit(0);
}

if (key === 'delivery') {
  process.stdout.write(process.env.OPENSPEC_DELIVERY || 'both\\n');
  process.exit(0);
}

if (key === 'workflows') {
  process.stdout.write('["new","verify"]\\n');
  process.exit(0);
  }

process.stderr.write('unsupported key:' + key);
process.exit(1);
`
  );
  prependPath(binDir);
  return binDir;
}

async function startServer(options: {
  port?: number;
  host?: string;
  cwd?: string;
  versionSnapshotService?: VersionSnapshotService;
  toolDetection?: { homeDir?: string; claudeConfigDir?: string };
} = {}) {
  const {
    cwd = await createTempDir('openspec-webui-server-cwd-'),
    // Never scan the real home folder: default to an empty temporary home.
    toolDetection = { homeDir: await createTempDir('openspec-webui-empty-home-'), claudeConfigDir: undefined },
    // Never spawn the CLI or query npm for the startup version check.
    versionSnapshotService = createStubVersionSnapshotService(),
    ...serverOptions
  } = options;
  const previousCwd = process.cwd();
  process.chdir(cwd);

  let server;
  try {
    server = await createServer({
      port: 0,
      host: '127.0.0.1',
      ...serverOptions,
      versionSnapshotService,
      toolDetection,
    });
  } finally {
    process.chdir(previousCwd);
  }

  return {
    server,
    baseUrl: server.url,
    async close() {
      await server.close();
    },
  };
}

async function apiJson(baseUrl: string, path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, init);
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  return { response, body };
}

function formatMessage(message: unknown): string {
  return JSON.stringify(message);
}

async function waitForWebSocketOpen(ws: WebSocket): Promise<void> {
  if (ws.readyState === WS_OPEN) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const handleOpen = () => {
      cleanup();
      resolve();
    };
    const handleError = () => {
      cleanup();
      reject(new Error('WebSocket failed to open'));
    };
    const cleanup = () => {
      ws.removeEventListener('open', handleOpen);
      ws.removeEventListener('error', handleError);
    };

    ws.addEventListener('open', handleOpen, { once: true });
    ws.addEventListener('error', handleError, { once: true });
  });
}

async function openWsClient(baseUrl: string) {
  const ws = new WebSocket(baseUrl.replace('http', 'ws') + '/ws');
  const recorder = createWsRecorder(ws);
  await waitForWebSocketOpen(ws);
  return { ws, recorder };
}

function sendWsJson(ws: WebSocket, payload: unknown) {
  ws.send(JSON.stringify(payload));
}

async function readRegistry(configHome: string) {
  const raw = await readFile(join(configHome, 'openspec-webui', 'projects.json'), 'utf8');
  return JSON.parse(raw) as {
    version: number;
    projects: Array<{ id: string; path: string; label: string }>;
    activeProjectId: string | null;
  };
}

/**
 * Registry-global summary pushes reach every client at their own pace, so the
 * ordered recorder skips them; tests that need them use createSummaryListener.
 */
const RECORDER_IGNORED_TYPES = new Set(['projects:summaries']);

function createWsRecorder(ws: WebSocket) {
  const queue: unknown[] = [];
  const waiters: Array<{
    mode: 'next' | 'none';
    resolve: (message: unknown) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (RECORDER_IGNORED_TYPES.has((message as { type?: string }).type ?? '')) {
      return;
    }
    const waiter = waiters.shift();
    if (waiter) {
      clearTimeout(waiter.timer);
      if (waiter.mode === 'none') {
        waiter.reject(new Error(`Unexpected WebSocket message: ${formatMessage(message)}`));
        return;
      }

      waiter.resolve(message);
      return;
    }

    queue.push(message);
  });

  return {
    async nextMessage(timeoutMs = 2_000): Promise<unknown> {
      if (queue.length > 0) {
        return queue.shift();
      }

      return new Promise((resolve, reject) => {
        const waiter = {
          mode: 'next' as const,
          resolve,
          reject,
          timer: setTimeout(() => {
            const index = waiters.indexOf(waiter);
            if (index >= 0) {
              waiters.splice(index, 1);
            }
            reject(new Error(`Timed out waiting for WebSocket message after ${timeoutMs}ms`));
          }, timeoutMs),
        };

        waiters.push(waiter);
      });
    },
    async expectNoMessage(timeoutMs = 250): Promise<void> {
      if (queue.length > 0) {
        assert.fail(`Unexpected WebSocket message: ${formatMessage(queue[0])}`);
      }

      await new Promise<void>((resolve, reject) => {
        const waiter = {
          mode: 'none' as const,
          resolve: () => {
            resolve();
          },
          reject,
          timer: setTimeout(() => {
            const index = waiters.indexOf(waiter);
            if (index >= 0) {
              waiters.splice(index, 1);
            }
            resolve();
          }, timeoutMs),
        };

        waiters.push(waiter);
      });
    },
  };
}

function assertProjectBoundMessage(
  message: unknown,
  expectedProjectId: string | null,
  expectedProjectName?: string
) {
  const payload = message as {
    type: string;
    activeProjectId: string | null;
    data?: { project?: { name?: string } } | null;
  };

  assert.equal(payload.type, 'project:bound');
  assert.equal(payload.activeProjectId, expectedProjectId);

  if (expectedProjectId === null) {
    assert.equal(payload.data ?? null, null);
    return;
  }

  assert.equal(payload.data?.project?.name, expectedProjectName);
}

test('server integration covers explicit websocket binding, scoped API routing, CRUD, and default-project activation without rebinding clients', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('alpha-project');
  const betaRoot = await createProjectFixture('beta-project');
  await installFakeOpenSpecCommand({
    readyProjectRoots: new Set([alphaRoot]),
    unavailableProjectRoots: new Set([betaRoot]),
  });

  const runtime = await startServer();
  let alphaClient: Awaited<ReturnType<typeof openWsClient>> | undefined;

  try {
    alphaClient = await openWsClient(runtime.baseUrl);
    const initMessage = await alphaClient.recorder.nextMessage();
    assert.deepEqual(initMessage, { type: 'connection:init', activeProjectId: null });

    let result = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(result.response.status, 503);
    assert.equal(result.body.code, 'NO_ACTIVE_PROJECT');

    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: alphaRoot }),
    });
    assert.equal(result.response.status, 201);
    assert.equal(result.body.project.path, alphaRoot);
    const alphaId = result.body.project.id as string;
    assert.equal(result.body.activeProjectId, alphaId);
    await alphaClient.recorder.expectNoMessage();

    sendWsJson(alphaClient.ws, { type: 'project:bind', projectId: alphaId });
    assertProjectBoundMessage(
      await alphaClient.recorder.nextMessage(),
      alphaId,
      'Alpha Project'
    );

    result = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.project.name, 'Alpha Project');

    result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');
    assert.deepEqual(result.body.availability.availableExpandedCommands, ['new', 'verify']);
    assert.equal(result.body.availability.profile, 'test-profile');
    assert.equal(result.body.availability.delivery, 'both');
    assert.deepEqual(result.body.availability.integrations, []);
    assert.deepEqual(result.body.availability.forms, []);
    // Static tool catalog is present even with zero detections.
    const staticToolOptions = result.body.availability.toolOptions as Array<Record<string, unknown>>;
    assert.ok(Array.isArray(staticToolOptions) && staticToolOptions.length > 0);
    assert.ok(staticToolOptions.some((o) => o.tool === 'Claude Code'));

    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: alphaRoot }),
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.project.id, alphaId);
    await alphaClient.recorder.expectNoMessage();

    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: betaRoot }),
    });
    assert.equal(result.response.status, 201);
    const betaId = result.body.project.id as string;
    await alphaClient.recorder.expectNoMessage();

    result = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(result.body.project.name, 'Beta Project');

    result = await apiJson(runtime.baseUrl, '/api/project', {
      headers: { 'X-Project-Id': alphaId },
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.project.name, 'Alpha Project');

    result = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.projects.length, 2);
    assert.equal(result.body.activeProjectId, betaId);

    result = await apiJson(runtime.baseUrl, '/api/commands/availability', {
      headers: { 'X-Project-Id': alphaId },
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');
    assert.deepEqual(result.body.availability.availableExpandedCommands, ['new', 'verify']);
    assert.equal(result.body.availability.profile, 'test-profile');

    result = await apiJson(runtime.baseUrl, '/api/commands/availability', {
      headers: { 'X-Project-Id': betaId },
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'unavailable');
    assert.match(result.body.availability.error, /workflow unavailable/i);

    const betaClient = await openWsClient(runtime.baseUrl);

    try {
      assert.deepEqual(await betaClient.recorder.nextMessage(), {
        type: 'connection:init',
        activeProjectId: betaId,
      });

      result = await apiJson(runtime.baseUrl, `/api/projects/${encodeURIComponent(alphaId)}/activate`, {
        method: 'POST',
      });
      assert.equal(result.response.status, 200);
      assert.equal(result.body.activeProjectId, alphaId);
      await alphaClient.recorder.expectNoMessage();
      await betaClient.recorder.expectNoMessage();

      result = await apiJson(runtime.baseUrl, '/api/project');
      assert.equal(result.body.project.name, 'Alpha Project');

      result = await apiJson(runtime.baseUrl, '/api/project', {
        headers: { 'X-Project-Id': betaId },
      });
      assert.equal(result.response.status, 200);
      assert.equal(result.body.project.name, 'Beta Project');

      result = await apiJson(runtime.baseUrl, '/api/commands/availability');
      assert.equal(result.response.status, 200);
      assert.equal(result.body.availability.status, 'ready');
      assert.deepEqual(result.body.availability.availableExpandedCommands, ['new', 'verify']);

      result = await apiJson(runtime.baseUrl, `/api/projects/${encodeURIComponent(alphaId)}`, {
        method: 'DELETE',
      });
      assert.equal(result.response.status, 200);
      assert.equal(result.body.removedProjectId, alphaId);
      assert.equal(result.body.activeProjectId, betaId);
      assertProjectBoundMessage(
        await alphaClient.recorder.nextMessage(),
        betaId,
        'Beta Project'
      );
      await betaClient.recorder.expectNoMessage();

      result = await apiJson(runtime.baseUrl, '/api/project');
      assert.equal(result.body.project.name, 'Beta Project');

      result = await apiJson(runtime.baseUrl, '/api/commands/availability');
      assert.equal(result.response.status, 200);
      assert.equal(result.body.availability.status, 'unavailable');
      assert.match(result.body.availability.error, /workflow unavailable/i);

      result = await apiJson(runtime.baseUrl, `/api/projects/${encodeURIComponent(betaId)}`, {
        method: 'DELETE',
      });
      assert.equal(result.response.status, 200);
      assert.equal(result.body.activeProjectId, null);
      assertProjectBoundMessage(await alphaClient.recorder.nextMessage(), null);
      assertProjectBoundMessage(await betaClient.recorder.nextMessage(), null);

      result = await apiJson(runtime.baseUrl, '/api/commands/availability');
      assert.equal(result.response.status, 200);
      assert.equal(result.body.availability.status, 'unavailable');
      assert.equal(result.body.availability.error, 'No active project selected');
      assert.equal(result.body.availability.delivery, null);
      assert.deepEqual(result.body.availability.integrations, []);
      assert.deepEqual(result.body.availability.forms, []);
      // Static tool catalog is present even when no project is selected.
      const staticToolOptions = result.body.availability.toolOptions as Array<Record<string, unknown>>;
      assert.ok(Array.isArray(staticToolOptions) && staticToolOptions.length > 0);
      assert.ok(staticToolOptions.some((o) => o.tool === 'Claude Code'));
    } finally {
      betaClient.ws.close();
    }

    const registry = await readRegistry(configHome);
    assert.deepEqual(registry.projects, []);
    assert.equal(registry.activeProjectId, null);
  } finally {
    // Close the server even when the client failed to connect, so a failure
    // cannot leave a listening socket that keeps the test process alive.
    alphaClient?.ws.close();
    await runtime.close();
  }
});

test('startup bootstraps a valid cwd openspec directory and removes stale persisted invalid paths', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const validRoot = await createProjectFixture('bootstrap-project');
  const invalidRoot = join(await createTempDir('openspec-webui-stale-project-'), 'missing-project');

  await mkdir(join(configHome, 'openspec-webui'), { recursive: true });
  await writeFile(
    join(configHome, 'openspec-webui', 'projects.json'),
    JSON.stringify(
      {
        version: 1,
        projects: [
          {
            id: 'stale-project',
            path: invalidRoot,
            label: 'Stale Project',
            addedAt: 1,
            lastOpenedAt: 1,
          },
        ],
        activeProjectId: 'stale-project',
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  const runtime = await startServer({ cwd: join(validRoot, 'openspec') });

  try {
    const result = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.projects.length, 1);
    assert.equal(result.body.projects[0].path, validRoot);
    assert.equal(result.body.activeProjectId, result.body.projects[0].id);

    const project = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(project.response.status, 200);
    assert.equal(project.body.project.name, 'Bootstrap Project');

    const registry = await readRegistry(configHome);
    assert.equal(registry.projects.length, 1);
    assert.equal(registry.projects[0]?.path, validRoot);
    assert.equal(registry.activeProjectId, registry.projects[0]?.id ?? null);
  } finally {
    await runtime.close();
  }
});

test('startup with existing registered projects suppresses cwd bootstrap and preserves the global default', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const existingRoot = await createProjectFixture('existing-project');
  const cwdRoot = await createProjectFixture('cwd-project');

  await mkdir(join(configHome, 'openspec-webui'), { recursive: true });
  await writeFile(
    join(configHome, 'openspec-webui', 'projects.json'),
    JSON.stringify(
      {
        version: 1,
        projects: [
          {
            id: 'existing-project',
            path: existingRoot,
            label: 'Existing Project',
            addedAt: 1,
            lastOpenedAt: 1,
          },
        ],
        activeProjectId: 'existing-project',
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  const runtime = await startServer({ cwd: join(cwdRoot, 'openspec') });

  try {
    const projects = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(projects.response.status, 200);
    assert.equal(projects.body.projects.length, 1);
    assert.equal(projects.body.projects[0].id, 'existing-project');
    assert.equal(projects.body.projects[0].path, existingRoot);
    assert.equal(projects.body.activeProjectId, 'existing-project');

    const project = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(project.response.status, 200);
    assert.equal(project.body.project.name, 'Existing Project');

    const registry = await readRegistry(configHome);
    assert.equal(registry.projects.length, 1);
    assert.equal(registry.projects[0]?.id, 'existing-project');
    assert.equal(registry.projects[0]?.path, existingRoot);
    assert.equal(registry.activeProjectId, 'existing-project');
  } finally {
    await runtime.close();
  }
});

test('startup with registered projects but no active default still suppresses cwd bootstrap', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const existingRoot = await createProjectFixture('existing-project');
  const cwdRoot = await createProjectFixture('cwd-project');

  await mkdir(join(configHome, 'openspec-webui'), { recursive: true });
  await writeFile(
    join(configHome, 'openspec-webui', 'projects.json'),
    JSON.stringify(
      {
        version: 1,
        projects: [
          {
            id: 'existing-project',
            path: existingRoot,
            label: 'Existing Project',
            addedAt: 1,
            lastOpenedAt: 1,
          },
        ],
        activeProjectId: null,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  const runtime = await startServer({ cwd: join(cwdRoot, 'openspec') });

  try {
    const projects = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(projects.response.status, 200);
    assert.equal(projects.body.projects.length, 1);
    assert.equal(projects.body.projects[0].id, 'existing-project');
    assert.equal(projects.body.projects[0].path, existingRoot);
    assert.equal(projects.body.activeProjectId, null);

    const registry = await readRegistry(configHome);
    assert.equal(registry.projects.length, 1);
    assert.equal(registry.projects[0]?.id, 'existing-project');
    assert.equal(registry.projects[0]?.path, existingRoot);
    assert.equal(registry.activeProjectId, null);
  } finally {
    await runtime.close();
  }
});

test('startup from a non-project cwd succeeds without auto-adding a project or bootstrap warnings', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  const nonProjectRoot = await createTempDir('openspec-webui-non-project-cwd-');
  process.env.XDG_CONFIG_HOME = configHome;
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map((arg) => String(arg)).join(' '));
  };

  let runtime: Awaited<ReturnType<typeof startServer>> | null = null;

  try {
    runtime = await startServer({ cwd: nonProjectRoot });

    const projects = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(projects.response.status, 200);
    assert.deepEqual(projects.body.projects, []);
    assert.equal(projects.body.activeProjectId, null);

    const project = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(project.response.status, 503);
    assert.equal(project.body.code, 'NO_ACTIVE_PROJECT');

    const registry = await readRegistry(configHome);
    assert.deepEqual(registry.projects, []);
    assert.equal(registry.activeProjectId, null);

    assert.deepEqual(
      warnings.filter((warning) => warning.includes('Failed to bootstrap startup project')),
      []
    );
  } finally {
    console.warn = originalWarn;
    await runtime?.close();
  }
});

test('version status endpoint returns current, latest, and registered project guidance data', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('alpha-project');
  await installFakeOpenSpecCommand({
    readyProjectRoots: new Set([projectRoot]),
    version: '1.3.1',
  });

  const versionSnapshotService = createVersionSnapshotService({
    autoStart: false,
    deps: {
      getWebUiCurrentVersion: () => '0.1.0',
      fetchLatestPackageVersion: async (packageName: string) => packageName === 'openspec-webui' ? '0.2.0' : '1.4.0',
      readOpenSpecVersion: async () => '1.3.1',
      now: () => new Date('2026-04-29T00:00:00.000Z'),
    },
  });
  await versionSnapshotService.refresh();

  const runtime = await startServer({ versionSnapshotService });

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/version-status');
    assert.equal(result.response.status, 200);
    assert.equal(typeof result.body.checkedAt, 'string');
    assert.equal(result.body.loading, false);
    assert.equal(result.body.tools.webui.currentVersion, '0.1.0');
    assert.equal(result.body.tools.webui.latestVersion, '0.2.0');
    assert.equal(result.body.tools.openspec.currentVersion, '1.3.1');
    assert.equal(result.body.tools.openspec.latestVersion, '1.4.0');
  } finally {
    await runtime.close();
  }
});

test('POST /api/version-status/refresh triggers a server-side refresh and returns the updated snapshot', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('refresh-project');
  await installFakeOpenSpecCommand({
    readyProjectRoots: new Set([projectRoot]),
    version: '1.3.1',
  });

  let refreshCallCount = 0;
  const versionSnapshotService = createVersionSnapshotService({
    autoStart: false,
    deps: {
      getWebUiCurrentVersion: () => '0.1.0',
      fetchLatestPackageVersion: async (packageName: string) => {
        refreshCallCount += 1;
        return packageName === 'openspec-webui' ? '0.2.0' : '1.4.0';
      },
      readOpenSpecVersion: async () => '1.3.1',
      now: () => new Date('2026-04-30T00:00:00.000Z'),
    },
  });
  await versionSnapshotService.refresh();

  const runtime = await startServer({ versionSnapshotService });

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const before = await apiJson(runtime.baseUrl, '/api/version-status');
    assert.equal(before.response.status, 200);
    assert.equal(before.body.checkedAt, '2026-04-30T00:00:00.000Z');

    const result = await apiJson(runtime.baseUrl, '/api/version-status/refresh', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.loading, false);
    assert.equal(typeof result.body.checkedAt, 'string');
    assert.equal(result.body.tools.webui.currentVersion, '0.1.0');
    assert.equal(result.body.tools.webui.latestVersion, '0.2.0');
    assert.equal(result.body.tools.openspec.currentVersion, '1.3.1');
    assert.equal(result.body.tools.openspec.latestVersion, '1.4.0');
    assert.equal(refreshCallCount, 4);
  } finally {
    await runtime.close();
  }
});

test('server reports a helpful error when the port is already in use', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  const nonProjectRoot = await createTempDir('openspec-webui-port-check-cwd-');
  process.env.XDG_CONFIG_HOME = configHome;
  process.chdir(nonProjectRoot);

  const blocker = createTcpServer();
  await new Promise<void>((resolve, reject) => {
    blocker.once('error', reject);
    blocker.listen(0, '127.0.0.1', () => {
      blocker.off('error', reject);
      resolve();
    });
  });

  const address = blocker.address();
  assert.ok(address && typeof address !== 'string');

  try {
    await assert.rejects(
      () => createServer({
        port: address.port,
        host: '127.0.0.1',
        versionSnapshotService: createStubVersionSnapshotService(),
      }),
      new RegExp(`Port ${address.port} is already in use`)
    );
  } finally {
    await new Promise<void>((resolve, reject) => {
      blocker.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
});

test('activation rollback on parse failure keeps the previous active project context when the target session is not loaded', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('healthy-project');
  const brokenRoot = await createBrokenProjectFixture('broken-project');
  const nonProjectRoot = await createTempDir('openspec-webui-activation-cwd-');

  await mkdir(join(configHome, 'openspec-webui'), { recursive: true });
  await writeFile(
    join(configHome, 'openspec-webui', 'projects.json'),
    JSON.stringify(
      {
        version: 1,
        projects: [
          {
            id: 'healthy-project-id',
            path: alphaRoot,
            label: 'Healthy Project',
            addedAt: 1,
            lastOpenedAt: 2,
          },
          {
            id: 'broken-project-id',
            path: brokenRoot,
            label: 'Broken Project',
            addedAt: 3,
            lastOpenedAt: 4,
          },
        ],
        activeProjectId: 'healthy-project-id',
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  const runtime = await startServer({ cwd: nonProjectRoot });

  try {
    let result = await apiJson(runtime.baseUrl, `/api/projects/${encodeURIComponent('broken-project-id')}/activate`, {
      method: 'POST',
    });
    assert.equal(result.response.status, 500);
    assert.equal(result.body.code, 'ACTIVATION_FAILED');

    result = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.project.name, 'Healthy Project');

    const projects = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(projects.response.status, 200);
    assert.equal(projects.body.projects.length, 2);
    assert.equal(projects.body.activeProjectId, 'healthy-project-id');
  } finally {
    await runtime.close();
  }
});

test('activation succeeds when config.yaml is malformed but the viewer can expose degraded project data', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('healthy-project');
  const invalidRoot = await createProjectFixture('invalid-project');
  const nonProjectRoot = await createTempDir('openspec-webui-invalid-activation-cwd-');

  await writeFile(
    join(invalidRoot, 'openspec', 'config.yaml'),
    'schema: default-workflow\ncontext: "Broken "quote" content"\n',
    'utf8'
  );

  await mkdir(join(configHome, 'openspec-webui'), { recursive: true });
  await writeFile(
    join(configHome, 'openspec-webui', 'projects.json'),
    JSON.stringify(
      {
        version: 1,
        projects: [
          {
            id: 'healthy-project-id',
            path: alphaRoot,
            label: 'Healthy Project',
            addedAt: 1,
            lastOpenedAt: 2,
          },
          {
            id: 'invalid-project-id',
            path: invalidRoot,
            label: 'Invalid Project',
            addedAt: 3,
            lastOpenedAt: 4,
          },
        ],
        activeProjectId: 'healthy-project-id',
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  const runtime = await startServer({ cwd: nonProjectRoot });

  try {
    let result = await apiJson(runtime.baseUrl, `/api/projects/${encodeURIComponent('invalid-project-id')}/activate`, {
      method: 'POST',
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.activeProjectId, 'invalid-project-id');

    result = await apiJson(runtime.baseUrl, '/api/project');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.project.name, 'Invalid Project');
    assert.equal(result.body.project.planningContext.status, 'invalid');
    assert.match(result.body.project.planningContext.parseErrors[0], /Unexpected scalar/);
  } finally {
    await runtime.close();
  }
});

test('project-scoped websocket refresh only reaches clients bound to the changed project', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('alpha-project');
  const betaRoot = await createProjectFixture('beta-project');

  const runtime = await startServer();

  try {
    let result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: alphaRoot }),
    });
    assert.equal(result.response.status, 201);
    const alphaId = result.body.project.id as string;

    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: betaRoot }),
    });
    assert.equal(result.response.status, 201);
    const betaId = result.body.project.id as string;

    const alphaClient = await openWsClient(runtime.baseUrl);
    const betaClient = await openWsClient(runtime.baseUrl);

    try {
      assert.deepEqual(await alphaClient.recorder.nextMessage(), {
        type: 'connection:init',
        activeProjectId: betaId,
      });
      assert.deepEqual(await betaClient.recorder.nextMessage(), {
        type: 'connection:init',
        activeProjectId: betaId,
      });

      sendWsJson(alphaClient.ws, { type: 'project:bind', projectId: alphaId });
      assertProjectBoundMessage(
        await alphaClient.recorder.nextMessage(),
        alphaId,
        'Alpha Project'
      );

      await writeFile(
        join(alphaRoot, 'openspec', 'config.yaml'),
        createProjectConfigYaml('alpha-project', {
          context: 'Updated description for alpha-project.\nSupports refreshed planning context.',
          schema: 'refined-workflow',
        }),
        'utf8'
      );

      const message = await alphaClient.recorder.nextMessage(3_000);
      const refresh = message as {
        type: string;
        entity: string;
        cause?: { type: string; path?: string };
        data?: {
          project?: {
            name?: string;
            description?: string;
            path?: string;
            planningContext?: {
              source?: { path?: string; type?: string };
              status?: string;
              aiContext?: string;
              workflowSchema?: string;
            };
            legacyProjectDoc?: unknown;
            migrationState?: string;
            content?: string;
          };
        };
      };
      assert.equal(refresh.type, 'data:refresh');
      assert.equal(refresh.entity, 'project');
      assert.equal(refresh.data?.project?.name, 'Alpha Project');
      assert.equal(refresh.data?.project?.description, 'Updated description for alpha-project.');
      assert.equal(refresh.data?.project?.path, join(alphaRoot, 'openspec', 'config.yaml'));
      assert.equal(
        refresh.data?.project?.planningContext?.source?.path,
        join(alphaRoot, 'openspec', 'config.yaml')
      );
      assert.equal(refresh.data?.project?.planningContext?.source?.type, 'config');
      assert.equal(refresh.data?.project?.planningContext?.status, 'parsed');
      assert.equal(
        refresh.data?.project?.planningContext?.aiContext,
        'Updated description for alpha-project.\nSupports refreshed planning context.'
      );
      assert.equal(refresh.data?.project?.planningContext?.workflowSchema, 'refined-workflow');
      assert.equal(refresh.data?.project?.legacyProjectDoc ?? null, null);
      assert.equal(refresh.data?.project?.migrationState, 'config-only');
      assert.match(refresh.data?.project?.content ?? '', /Updated description for alpha-project\./);
      // Verify cause metadata from watcher event is present
      assert.ok(refresh.cause, 'refresh should include cause metadata for watcher-driven events');
      assert.equal(refresh.cause!.type, 'change');
      assert.equal(refresh.cause!.path, join(alphaRoot, 'openspec', 'config.yaml'));
      await betaClient.recorder.expectNoMessage(500);
    } finally {
      alphaClient.ws.close();
      betaClient.ws.close();
    }
  } finally {
    await runtime.close();
  }
});

test('project-scoped websocket refresh publishes degraded invalid planning context after malformed config change', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('alpha-project');

  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: alphaRoot }),
    });
    assert.equal(result.response.status, 201);
    const alphaId = result.body.project.id as string;

    const alphaClient = await openWsClient(runtime.baseUrl);

    try {
      assert.deepEqual(await alphaClient.recorder.nextMessage(), {
        type: 'connection:init',
        activeProjectId: alphaId,
      });

      sendWsJson(alphaClient.ws, { type: 'project:bind', projectId: alphaId });
      assertProjectBoundMessage(await alphaClient.recorder.nextMessage(), alphaId, 'Alpha Project');

      await writeFile(
        join(alphaRoot, 'openspec', 'config.yaml'),
        'schema: default-workflow\ncontext: "Broken "quote" content"\n',
        'utf8'
      );

      const refresh = (await alphaClient.recorder.nextMessage(3_000)) as {
        type: string;
        entity: string;
        cause?: { type: string; path?: string };
        data?: {
          project?: {
            planningContext?: {
              status?: string;
              parseErrors?: string[];
              rawConfig?: string;
            };
            description?: string;
          };
        };
      };

      assert.equal(refresh.type, 'data:refresh');
      assert.equal(refresh.entity, 'project');
      assert.equal(refresh.data?.project?.description, '');
      assert.equal(refresh.data?.project?.planningContext?.status, 'invalid');
      assert.match(refresh.data?.project?.planningContext?.parseErrors?.[0] ?? '', /Unexpected scalar/);
      assert.equal(
        refresh.data?.project?.planningContext?.rawConfig,
        'schema: default-workflow\ncontext: "Broken "quote" content"\n'
      );
      // Verify cause metadata from watcher event is present
      assert.ok(refresh.cause, 'refresh should include cause metadata for watcher-driven events');
      assert.equal(refresh.cause!.type, 'change');
      assert.equal(refresh.cause!.path, join(alphaRoot, 'openspec', 'config.yaml'));
    } finally {
      alphaClient.ws.close();
    }
  } finally {
    await runtime.close();
  }
});

test('filesystem browse endpoint returns default listings and expected error payloads', async () => {
  // Not the real home folder: a slow network drive in it would keep this process from ending.
  const home = await createTempDir('openspec-webui-browse-home-');
  await mkdir(join(home, 'project', 'openspec'), { recursive: true });
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/fs/browse');
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      path: home,
      parent: resolve(home, '..'),
      dirs: [{ name: 'project', path: join(home, 'project'), hasOpenSpec: true }],
    });
  } finally {
    await runtime.close();
  }

  const missingPath = join(await createTempDir('openspec-webui-browse-missing-parent-'), 'missing');
  const fileRoot = await createTempDir('openspec-webui-browse-file-');
  const filePath = join(fileRoot, 'plain-file.txt');
  await writeFile(filePath, 'not a directory', 'utf8');

  const secondRuntime = await startServer();

  try {
    let result = await apiJson(secondRuntime.baseUrl, `/api/fs/browse?path=${encodeURIComponent(missingPath)}`);
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      path: missingPath,
      parent: null,
      dirs: [],
      error: 'Directory not found',
    });

    result = await apiJson(secondRuntime.baseUrl, `/api/fs/browse?path=${encodeURIComponent(filePath)}`);
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      path: filePath,
      parent: null,
      dirs: [],
      error: 'Not a directory',
    });
  } finally {
    await secondRuntime.close();
  }
});

test('filesystem browse endpoint excludes hidden directories and reports hasOpenSpec', async () => {
  const browseRoot = await createTempDir('openspec-webui-browse-root-');
  const alphaDir = join(browseRoot, 'alpha');
  const betaDir = join(browseRoot, 'beta');
  const hiddenDir = join(browseRoot, '.hidden');

  await mkdir(join(alphaDir, 'openspec'), { recursive: true });
  await mkdir(betaDir, { recursive: true });
  await mkdir(hiddenDir, { recursive: true });
  await writeFile(join(browseRoot, 'notes.txt'), 'ignore me', 'utf8');

  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, `/api/fs/browse?path=${encodeURIComponent(browseRoot)}`);
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      path: browseRoot,
      parent: resolve(browseRoot, '..'),
      dirs: [
        {
          name: 'alpha',
          path: alphaDir,
          hasOpenSpec: true,
        },
        {
          name: 'beta',
          path: betaDir,
          hasOpenSpec: false,
        },
      ],
    });
  } finally {
    await runtime.close();
  }
});

// ── Validation endpoint tests ──────────────────────────────────────────────

const PASSING_VALIDATION_OUTPUT = JSON.stringify({
  items: [
    { id: 'my-spec', type: 'spec', valid: true, issues: [] },
    { id: 'my-change', type: 'change', valid: true, issues: [] },
  ],
  summary: { totals: { items: 2, passed: 2, failed: 0 }, byType: {} },
  version: '1.0',
});

const FAILING_VALIDATION_OUTPUT = JSON.stringify({
  items: [
    {
      id: 'bad-spec',
      type: 'spec',
      valid: false,
      issues: [
        { level: 'ERROR', path: 'file', message: 'Missing required section' },
        { level: 'WARNING', path: 'requirements[0]', message: 'Long text' },
      ],
    },
    { id: 'good-change', type: 'change', valid: true, issues: [] },
  ],
  summary: { totals: { items: 2, passed: 1, failed: 1 }, byType: {} },
  version: '1.0',
});

const ATTENTION_VALIDATION_OUTPUT = JSON.stringify({
  items: [
    {
      id: 'warning-spec',
      type: 'spec',
      valid: true,
      issues: [{ level: 'WARNING', path: 'requirements[0]', message: 'Needs review' }],
    },
    {
      id: 'info-spec',
      type: 'spec',
      valid: true,
      issues: [{ level: 'INFO', path: 'requirements[1]', message: 'Long text' }],
    },
    { id: 'clean-change', type: 'change', valid: true, issues: [] },
  ],
  summary: { totals: { items: 3, passed: 3, failed: 0 }, byType: {} },
  version: '1.0',
});

const WARNING_ONLY_INVALID_OUTPUT = JSON.stringify({
  items: [
    {
      id: 'warn-invalid-spec',
      type: 'spec',
      valid: false,
      issues: [{ level: 'WARNING', path: 'requirements[0]', message: 'Needs review' }],
    },
    {
      id: 'info-invalid-spec',
      type: 'spec',
      valid: false,
      issues: [{ level: 'INFO', path: 'overview', message: 'Consider expanding' }],
    },
    { id: 'clean-change', type: 'change', valid: true, issues: [] },
  ],
  summary: { totals: { items: 3, passed: 1, failed: 2 }, byType: {} },
  version: '1.0',
});

test('lifecycle-actions returns CLI actions with the config line, and is unavailable on older CLIs', async () => {
  const configHome = await createTempDir('openspec-webui-lifecycle-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('lifecycle-project');
  const configPath = join(projectRoot, 'openspec', 'config.yaml');
  await writeFile(configPath, `${createProjectConfigYaml('lifecycle-project')}lifecycle:\n  actions: {}\n`, 'utf8');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const older = await apiJson(runtime.baseUrl, '/api/lifecycle-actions');
    assert.equal(older.response.status, 200);
    assert.deepEqual(older.body, { status: 'unavailable' });

    process.env.LIFECYCLE_OUTPUT = JSON.stringify({
      root: { path: '__CWD__', source: 'nearest' },
      hooks: [{ hook: 'change.apply.before', actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', instructions: 'Tell the team.' }] }],
    });
    const ok = await apiJson(runtime.baseUrl, '/api/lifecycle-actions');
    assert.equal(ok.response.status, 200);
    assert.equal(ok.body.status, 'ok');
    assert.equal(ok.body.line, 8);
    assert.equal(realpathSync(ok.body.configPath), realpathSync(configPath));
    assert.deepEqual(ok.body.hooks, [
      { hook: 'change.apply.before', actions: [{ id: 'notify', mode: 'suggest', title: 'Notify', instructions: 'Tell the team.' }] },
    ]);

    process.env.LIFECYCLE_OUTPUT = JSON.stringify({
      status: [{ severity: 'error', code: 'invalid_lifecycle_config', message: "Unknown hook 'change.nope'.", target: 'lifecycle' }],
    });
    process.env.LIFECYCLE_EXIT_CODE = '1';
    const invalid = await apiJson(runtime.baseUrl, '/api/lifecycle-actions');
    assert.equal(invalid.body.status, 'invalid');
    assert.equal(invalid.body.line, 8);
    assert.deepEqual(invalid.body.issues, ["Unknown hook 'change.nope'."]);
  } finally {
    delete process.env.LIFECYCLE_OUTPUT;
    delete process.env.LIFECYCLE_EXIT_CODE;
    await runtime.close();
  }
});

test('planning-root-config parses a pointer project\'s Store config and skips the CLI without a pointer', async () => {
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-planning-root-cfg-');
  const plain = await createProjectFixture('plain-config-project');
  const pointer = await createProjectFixture('pointer-project');
  await writeFile(join(pointer, 'openspec', 'config.yaml'), 'store: team\n');
  const store = await createTempDir('openspec-webui-store-root-');
  await mkdir(join(store, 'openspec', 'specs'), { recursive: true });
  await writeFile(join(store, 'openspec', 'config.yaml'), 'schema: spec-driven\ncontext: |\n  Store context.\n');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([plain, pointer]) });
  const runtime = await startServer();

  try {
    const plainId = await addProject(runtime.baseUrl, plain);
    const pointerId = await addProject(runtime.baseUrl, pointer);
    const read = async (id: string) =>
      (await apiJson(runtime.baseUrl, '/api/planning-root-config', { headers: { 'X-Project-Id': id } })).body;

    // Would answer with the Store, but a project without a pointer never asks.
    process.env.CONTEXT_OUTPUT = JSON.stringify({ root: { path: store, source: 'declared', store_id: 'team' }, members: [], status: [] });
    assert.deepEqual(await read(plainId), { status: 'unavailable' });

    const ok = await read(pointerId);
    assert.equal(ok.status, 'ok');
    assert.equal(ok.storeId, 'team');
    assert.equal(ok.planningContext.aiContext, 'Store context.');
    assert.equal(realpathSync(ok.planningContext.source.path), realpathSync(join(store, 'openspec', 'config.yaml')));

    process.env.CONTEXT_OUTPUT = JSON.stringify({
      root: null,
      members: [],
      status: [{ severity: 'error', code: 'no_registered_stores', message: "Unknown store 'team'." }],
    });
    process.env.CONTEXT_EXIT_CODE = '1';
    assert.deepEqual(await read(pointerId), { status: 'error', code: 'no_registered_stores', message: "Unknown store 'team'." });
  } finally {
    delete process.env.CONTEXT_OUTPUT;
    delete process.env.CONTEXT_EXIT_CODE;
    await runtime.close();
  }
});

test('store-checkout reports the bound checkout, the CLI error, and unavailable without an answer', async () => {
  const configHome = await createTempDir('openspec-webui-store-checkout-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('dedicated-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    // A CLI that answers `context` with something else (here: no handler).
    const unavailable = await apiJson(runtime.baseUrl, '/api/store-checkout');
    assert.equal(unavailable.response.status, 200);
    assert.deepEqual(unavailable.body, { kind: 'unavailable' });

    process.env.CONTEXT_OUTPUT = JSON.stringify({
      root: {
        path: '__CWD__/openspec/.local/team-plans',
        source: 'declared',
        store_id: 'team-plans',
        binding: '__CWD__/openspec/.local/store-checkout.yaml',
      },
      members: [],
      status: [],
    });
    const bound = await apiJson(runtime.baseUrl, '/api/store-checkout');
    assert.equal(bound.body.kind, 'bound');
    assert.equal(bound.body.storeId, 'team-plans');
    assert.equal(realpathSync(bound.body.path.replace(/[\\/]openspec[\\/]\.local[\\/]team-plans$/, '')), realpathSync(projectRoot));

    process.env.CONTEXT_OUTPUT = JSON.stringify({
      root: null,
      members: [],
      status: [{ severity: 'error', code: 'store_checkout_unbound', message: 'Needs a checkout.', fix: 'Agent text.', recovery: 'agent' }],
    });
    process.env.CONTEXT_EXIT_CODE = '1';
    const unbound = await apiJson(runtime.baseUrl, '/api/store-checkout');
    assert.deepEqual(unbound.body, { kind: 'error', code: 'store_checkout_unbound', message: 'Needs a checkout.' });
  } finally {
    delete process.env.CONTEXT_OUTPUT;
    delete process.env.CONTEXT_EXIT_CODE;
    await runtime.close();
  }
});

test('validate keeps lifecycle config items with the config file path and lifecycle line', async () => {
  const configHome = await createTempDir('openspec-webui-validate-config-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('config-item-project');
  const configPath = join(projectRoot, 'openspec', 'config.yaml');
  await writeFile(configPath, `${createProjectConfigYaml('config-item-project')}lifecycle:\n  triggers: []\n`, 'utf8');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = JSON.stringify({
    items: [
      { id: 'lifecycle', type: 'config', valid: false, issues: [{ level: 'ERROR', path: 'lifecycle', message: "Unknown hook 'change.nope'." }], durationMs: 0 },
    ],
    summary: { totals: { items: 1, passed: 0, failed: 1 }, byType: {} },
    version: '1.0',
    root: { path: projectRoot, source: 'nearest' },
  });
  process.env.VALIDATE_EXIT_CODE = '1';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'failed');
    const [item] = result.body.items;
    assert.equal(item.type, 'config');
    assert.equal(item.name, 'lifecycle');
    assert.equal(item.status, 'failed');
    assert.equal(item.line, 8);
    assert.equal(realpathSync(item.filePath), realpathSync(configPath));
    assert.equal(result.body.failedItems[0].line, 8);
    assert.equal(result.body.issueItems[0].filePath, item.filePath);
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate returns passed result when CLI reports all items valid', async () => {
  const configHome = await createTempDir('openspec-webui-validate-pass-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('valid-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = PASSING_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'passed');
    assert.equal(result.body.summary.totalItems, 2);
    assert.equal(result.body.summary.passed, 2);
    assert.equal(result.body.summary.failed, 0);
    assert.equal(result.body.summary.issueItems, 0);
    assert.deepEqual(result.body.summary.statusCounts, { passed: 2, info: 0, warning: 0, failed: 0 });
    assert.deepEqual(result.body.summary.severityCounts, { ERROR: 0, WARNING: 0, INFO: 0 });
    assert.equal(result.body.failedItems.length, 0);
    assert.equal(result.body.issueItems.length, 0);
    assert.equal(result.body.items.length, 2);
    assert.equal(result.body.items[0].status, 'passed');
    assert.equal(typeof result.body.runAt, 'string');
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate returns failed result when CLI reports validation errors (non-zero exit with valid JSON)', async () => {
  const configHome = await createTempDir('openspec-webui-validate-fail-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('fail-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = FAILING_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '1';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'failed');
    assert.equal(result.body.summary.totalItems, 2);
    assert.equal(result.body.summary.passed, 1);
    assert.equal(result.body.summary.failed, 1);
    assert.equal(result.body.summary.issueItems, 1);
    assert.deepEqual(result.body.summary.statusCounts, { passed: 1, info: 0, warning: 0, failed: 1 });
    assert.deepEqual(result.body.summary.severityCounts, { ERROR: 1, WARNING: 1, INFO: 0 });
    assert.equal(result.body.failedItems.length, 1);
    assert.equal(result.body.issueItems.length, 1);
    assert.equal(result.body.failedItems[0].id, 'bad-spec');
    assert.equal(result.body.failedItems[0].name, 'bad-spec');
    assert.equal(result.body.failedItems[0].type, 'spec');
    assert.equal(result.body.failedItems[0].valid, false);
    assert.equal(result.body.failedItems[0].status, 'failed');
    assert.equal(result.body.failedItems[0].issueCount, 2);
    assert.equal(result.body.failedItems[0].issues[0].level, 'ERROR');
    assert.equal(result.body.failedItems[0].issues[0].message, 'Missing required section');
    assert.equal(result.body.failedItems[0].issues[1].level, 'WARNING');
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate exposes warning and info issue items without failing the run', async () => {
  const configHome = await createTempDir('openspec-webui-validate-attention-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('attention-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = ATTENTION_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'passed');
    assert.equal(result.body.summary.totalItems, 3);
    assert.equal(result.body.summary.passed, 1);
    assert.equal(result.body.summary.failed, 0);
    assert.equal(result.body.summary.issueItems, 2);
    assert.deepEqual(result.body.summary.statusCounts, { passed: 1, info: 1, warning: 1, failed: 0 });
    assert.deepEqual(result.body.summary.severityCounts, { ERROR: 0, WARNING: 1, INFO: 1 });
    assert.equal(result.body.failedItems.length, 0);
    assert.equal(result.body.issueItems.length, 2);
    assert.equal(result.body.issueItems[0].status, 'warning');
    assert.equal(result.body.issueItems[1].status, 'info');
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate returns API error when CLI output is malformed', async () => {
  const configHome = await createTempDir('openspec-webui-validate-malformed-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('malformed-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = 'this is not json';
  process.env.VALIDATE_EXIT_CODE = '1';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 500);
    assert.equal(result.body.code, 'ACTIVATION_FAILED');
    assert.equal(result.body.metadata.command, 'openspec validate --all --strict --json');
    assert.equal(result.body.metadata.exitCode, 1);
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate returns API error when command cannot execute', async () => {
  const configHome = await createTempDir('openspec-webui-validate-execfail-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('execfail-project');

  // Install a fake command that only handles config, not validate — set env
  // to produce garbage output that cannot be parsed as JSON.
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = 'GARBAGE NOT JSON';
  process.env.VALIDATE_EXIT_CODE = '1';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 500);
    assert.equal(result.body.code, 'ACTIVATION_FAILED');
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate returns 503 when no project is active', async () => {
  const configHome = await createTempDir('openspec-webui-validate-noproj-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const nonProjectRoot = await createTempDir('openspec-webui-validate-noproj-cwd-');

  const runtime = await startServer({ cwd: nonProjectRoot });

  try {
    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 503);
    assert.equal(result.body.code, 'NO_ACTIVE_PROJECT');
  } finally {
    await runtime.close();
  }
});

test('validate honors X-Project-Id header for project scoping', async () => {
  const configHome = await createTempDir('openspec-webui-validate-scoped-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const alphaRoot = await createProjectFixture('alpha-val');
  const betaRoot = await createProjectFixture('beta-val');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([alphaRoot, betaRoot]) });

  process.env.VALIDATE_OUTPUT = JSON.stringify({
    items: [{ id: 'alpha-spec', type: 'spec', valid: true, issues: [] }],
    summary: { totals: { items: 1, passed: 1, failed: 0 }, byType: {} },
    version: '1.0',
  });
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    let result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: alphaRoot }),
    });
    const alphaId = result.body.project.id as string;

    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: betaRoot }),
    });

    // beta is now active; validate with X-Project-Id for alpha
    result = await apiJson(runtime.baseUrl, '/api/validate', {
      method: 'POST',
      headers: { 'X-Project-Id': alphaId },
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'passed');
    assert.equal(result.body.summary.totalItems, 1);
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('validate defaults to strict mode when body is empty', async () => {
  const configHome = await createTempDir('openspec-webui-validate-strict-default-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('strict-default-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const argsFile = join(await createTempDir('openspec-webui-validate-args-'), 'args.txt');
  process.env.VALIDATE_ARGS_FILE = argsFile;
  process.env.VALIDATE_OUTPUT = PASSING_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(result.response.status, 200);

    const { readFile: readFileAsync } = await import('node:fs/promises');
    const argsLines = (await readFileAsync(argsFile, 'utf8')).trim().split('\n');
    const lastArgs = JSON.parse(argsLines[argsLines.length - 1]);
    assert.ok(lastArgs.includes('--strict'));
    assert.ok(lastArgs.includes('--json'));
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    delete process.env.VALIDATE_ARGS_FILE;
    await runtime.close();
  }
});

test('validate omits --strict and includes --concurrency when options specify strict=false and concurrency=4', async () => {
  const configHome = await createTempDir('openspec-webui-validate-no-strict-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('no-strict-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const argsFile = join(await createTempDir('openspec-webui-validate-args-2-'), 'args.txt');
  process.env.VALIDATE_ARGS_FILE = argsFile;
  process.env.VALIDATE_OUTPUT = PASSING_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strict: false, concurrency: 4 }),
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'passed');

    const { readFile: readFileAsync } = await import('node:fs/promises');
    const argsLines = (await readFileAsync(argsFile, 'utf8')).trim().split('\n');
    const lastArgs = JSON.parse(argsLines[argsLines.length - 1]);
    assert.equal(lastArgs.includes('--strict'), false);
    assert.ok(lastArgs.includes('--concurrency'));
    assert.ok(lastArgs.includes('4'));
    assert.ok(lastArgs.includes('--json'));
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    delete process.env.VALIDATE_ARGS_FILE;
    await runtime.close();
  }
});

test('validate ignores invalid concurrency values and falls back to default', async () => {
  const configHome = await createTempDir('openspec-webui-validate-invalid-conc-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('invalid-conc-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const argsFile = join(await createTempDir('openspec-webui-validate-args-3-'), 'args.txt');
  process.env.VALIDATE_ARGS_FILE = argsFile;
  process.env.VALIDATE_OUTPUT = PASSING_VALIDATION_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strict: true, concurrency: -1 }),
    });
    assert.equal(result.response.status, 200);

    const { readFile: readFileAsync } = await import('node:fs/promises');
    const argsLines = (await readFileAsync(argsFile, 'utf8')).trim().split('\n');
    const lastArgs = JSON.parse(argsLines[argsLines.length - 1]);
    assert.ok(lastArgs.includes('--strict'));
    assert.equal(lastArgs.includes('--concurrency'), false);
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    delete process.env.VALIDATE_ARGS_FILE;
    await runtime.close();
  }
});

test('validate classifies valid=false WARNING-only items as warning, not failed', async () => {
  const configHome = await createTempDir('openspec-webui-validate-warn-invalid-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('warn-invalid-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.VALIDATE_OUTPUT = WARNING_ONLY_INVALID_OUTPUT;
  process.env.VALIDATE_EXIT_CODE = '0';

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/validate', { method: 'POST' });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'passed');
    assert.equal(result.body.summary.totalItems, 3);
    assert.equal(result.body.summary.passed, 1);
    assert.equal(result.body.summary.failed, 0);
    assert.equal(result.body.summary.issueItems, 2);
    assert.deepEqual(result.body.summary.statusCounts, { passed: 1, info: 1, warning: 1, failed: 0 });
    assert.deepEqual(result.body.summary.severityCounts, { ERROR: 0, WARNING: 1, INFO: 1 });
    assert.equal(result.body.failedItems.length, 0);
    assert.equal(result.body.issueItems.length, 2);
    assert.equal(result.body.issueItems[0].valid, false);
    assert.equal(result.body.issueItems[0].status, 'warning');
    assert.equal(result.body.issueItems[1].valid, false);
    assert.equal(result.body.issueItems[1].status, 'info');
  } finally {
    delete process.env.VALIDATE_OUTPUT;
    delete process.env.VALIDATE_EXIT_CODE;
    await runtime.close();
  }
});

test('GET /api/stores returns registered stores without requiring a project header', async () => {
  const configHome = await createTempDir('openspec-webui-stores-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('stores-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.STORE_LIST_OUTPUT = JSON.stringify({
    stores: [
      { id: 'store-a', root: '/store/a' },
      { id: 'store-b', root: '/store/b' },
    ],
    status: [],
  });

  const runtime = await startServer();

  try {
    // No X-Project-Id header and no active project: the route must still work.
    const result = await apiJson(runtime.baseUrl, '/api/stores');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'stores');
    assert.deepEqual(result.body.stores, [
      { id: 'store-a', root: resolve('/store/a') },
      { id: 'store-b', root: resolve('/store/b') },
    ]);
    assert.equal(result.body.reason, null);
    assert.equal(typeof result.body.checkedAt, 'string');
  } finally {
    delete process.env.STORE_LIST_OUTPUT;
    await runtime.close();
  }
});

test('GET /api/tool-reference returns static reference data without an active project', async () => {
  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/tool-reference');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.officialSource.version, 'v2.5.0');
    assert.equal(result.body.officialSource.verifiedAt, '2026-12-29');
    assert.equal(result.body.officialDefinitions.length, 87);
    assert.equal(result.body.toolNames.kimi, 'Kimi Code');
    assert.equal(result.body.toolNames['amazon-q'], 'Amazon Q Developer');
    assert.deepEqual(result.body.scopeSupport.source, { openspecTag: 'v2.5.0', skillsVersion: '1.11.0' });
    assert.deepEqual(result.body.scopeSupport.tools.claude, {
      kind: 'linked', globalDir: '.claude/skills', env: { name: 'CLAUDE_CONFIG_DIR', path: 'skills' },
    });
    assert.deepEqual(result.body.scopeSupport.tools.eve, { kind: 'project-only' });
    const grokBuild = result.body.sharedCompatibility.find(
      (record: { clientId: string; openSpecToolId?: string }) => record.clientId === 'grok-build'
    );
    assert.equal(grokBuild?.openSpecToolId, 'grok');
  } finally {
    await runtime.close();
  }
});

test('GET /api/stores returns empty when the CLI reports no stores', async () => {
  const configHome = await createTempDir('openspec-webui-stores-empty-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('stores-empty-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.STORE_LIST_OUTPUT = JSON.stringify({ stores: [], status: [] });

  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/stores');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'empty');
    assert.deepEqual(result.body.stores, []);
    assert.equal(result.body.reason, null);
  } finally {
    delete process.env.STORE_LIST_OUTPUT;
    await runtime.close();
  }
});

test('GET /api/stores returns unavailable with structured reason on CLI failure', async () => {
  const configHome = await createTempDir('openspec-webui-stores-fail-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('stores-fail-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  process.env.STORE_LIST_OUTPUT = 'not valid json';
  process.env.STORE_LIST_EXIT_CODE = '1';

  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/stores');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.status, 'unavailable');
    assert.deepEqual(result.body.stores, []);
    assert.equal(result.body.reason.code, 'CLI_ERROR');
    assert.equal(result.body.reason.exitCode, 1);
  } finally {
    delete process.env.STORE_LIST_OUTPUT;
    delete process.env.STORE_LIST_EXIT_CODE;
    await runtime.close();
  }
});

test('GET /api/projects includes read-only relationship facts derived from config', async () => {
  const configHome = await createTempDir('openspec-webui-projects-rel-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('rel-project');
  await writeFile(
    join(projectRoot, 'openspec', 'config.yaml'),
    `schema: default-workflow\ncontext: |\n  Relationship project context.\nstore: planning-store-1\nreferences:\n  - ref-a\n  - ref-b\n`,
    'utf8'
  );
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.projects.length, 1);
    assert.equal(result.body.projects[0].pointerStoreId, 'planning-store-1');
    assert.equal(result.body.projects[0].pointerStoreCheckout, 'shared');
    assert.deepEqual(result.body.projects[0].referenceStoreIds, ['ref-a', 'ref-b']);
  } finally {
    await runtime.close();
  }
});

test('GET /api/projects degrades relationship facts to null/empty for projects without store config', async () => {
  const configHome = await createTempDir('openspec-webui-projects-rel-none-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('plain-rel-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/projects');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.projects[0].pointerStoreId, null);
    assert.deepEqual(result.body.projects[0].referenceStoreIds, []);
  } finally {
    await runtime.close();
  }
});

test('POST /api/projects enriches the returned project with relationship facts', async () => {
  const configHome = await createTempDir('openspec-webui-projects-post-rel-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('post-rel-project');
  await writeFile(
    join(projectRoot, 'openspec', 'config.yaml'),
    `schema: default-workflow\ncontext: |\n  Post relationship context.\nstore: post-store\nreferences:\n  - post-ref-a\n  - { id: post-ref-b, remote: git@example.com:post-ref-b.git }\n`,
    'utf8'
  );
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    const result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });
    assert.equal(result.response.status, 201);
    assert.equal(result.body.project.pointerStoreId, 'post-store');
    assert.deepEqual(result.body.project.referenceStoreIds, ['post-ref-a', 'post-ref-b']);
  } finally {
    await runtime.close();
  }
});

test('command availability filters onboard from workflows even when the CLI reports it', async () => {
  const configHome = await createTempDir('openspec-webui-onboard-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('onboard-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  // Override the workflows response to include onboard.
  const binDir = await createTempDir('openspec-webui-onboard-bin-');
  await writeFakeOpenSpec(
    binDir,
    `const cwd = process.cwd();
const key = process.argv[4];
if (key === 'profile') { process.stdout.write('test-profile\\n'); process.exit(0); }
if (key === 'workflows') { process.stdout.write('["new","onboard","verify"]\\n'); process.exit(0); }
process.stderr.write('unsupported key:' + key);
process.exit(1);
`
  );
  prependPath(binDir);

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');
    assert.ok(!result.body.availability.workflows.includes('onboard'));
    assert.ok(result.body.availability.workflows.includes('new'));
    assert.ok(result.body.availability.workflows.includes('verify'));
    assert.ok(!result.body.availability.availableExpandedCommands.includes('onboard'));
  } finally {
    await runtime.close();
  }
});

test('availability route reports detected tool integrations and distinct forms', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('detection-project');

  // Repo-local OpenSpec-generated artifacts: a colon command, a dash command,
  // and a Kimi skill root.
  await mkdir(join(projectRoot, '.claude', 'commands', 'opsx'), { recursive: true });
  await writeFile(join(projectRoot, '.claude', 'commands', 'opsx', 'propose.md'), 'propose', 'utf8');
  await mkdir(join(projectRoot, '.cursor', 'commands'), { recursive: true });
  await writeFile(join(projectRoot, '.cursor', 'commands', 'opsx-propose.md'), 'propose', 'utf8');
  await mkdir(join(projectRoot, '.kimi-code', 'skills', 'openspec-propose'), { recursive: true });
  await writeFile(
    join(projectRoot, '.kimi-code', 'skills', 'openspec-propose', 'SKILL.md'),
    '# openspec-propose',
    'utf8'
  );
  await mkdir(join(projectRoot, '.codeassistant', 'commands'), { recursive: true });
  await writeFile(join(projectRoot, '.codeassistant', 'commands', 'opsx-apply.md'), 'apply', 'utf8');
  await mkdir(join(projectRoot, '.codeassistant', 'skills', 'openspec-propose'), { recursive: true });
  await writeFile(
    join(projectRoot, '.codeassistant', 'skills', 'openspec-propose', 'SKILL.md'),
    '# openspec-propose',
    'utf8'
  );

  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');
    assert.equal(result.body.availability.delivery, 'both');

    const byTool = new Map(
      (result.body.availability.integrations as Array<Record<string, unknown>>).map((i) => [
        i.tool,
        i,
      ])
    );

    assert.deepEqual(byTool.get('Claude Code'), {
      tool: 'Claude Code',
      scope: 'project',
      delivery: 'commands',
      form: 'opsx-colon',
      example: '/opsx:propose',
      source: '.claude/commands/opsx/propose.md',
      commands: {
        form: 'opsx-colon',
        items: [{ workflowId: 'propose', source: '.claude/commands/opsx/propose.md' }],
      },
      skills: null,
    });
    assert.deepEqual(byTool.get('Cursor'), {
      tool: 'Cursor',
      scope: 'project',
      delivery: 'commands',
      form: 'opsx-dash',
      example: '/opsx-propose',
      source: '.cursor/commands/opsx-propose.md',
      commands: {
        form: 'opsx-dash',
        items: [{ workflowId: 'propose', source: '.cursor/commands/opsx-propose.md' }],
      },
      skills: null,
    });
    assert.deepEqual(byTool.get('Kimi Code'), {
      tool: 'Kimi Code',
      scope: 'project',
      delivery: 'skills',
      form: 'skill-colon',
      example: '/skill:openspec-propose',
      source: '.kimi-code/skills/openspec-propose/SKILL.md',
      commands: null,
      skills: {
        form: 'skill-colon',
        items: [{ skillName: 'openspec-propose', source: '.kimi-code/skills/openspec-propose/SKILL.md' }],
      },
    });
    assert.deepEqual(byTool.get('SourceCraft Code Assistant'), {
      tool: 'SourceCraft Code Assistant',
      scope: 'project',
      delivery: 'both',
      form: 'opsx-dash',
      example: '/opsx-propose',
      source: '.codeassistant/commands/opsx-apply.md',
      commands: {
        form: 'opsx-dash',
        items: [{ workflowId: 'apply', source: '.codeassistant/commands/opsx-apply.md' }],
      },
      skills: {
        form: 'skill-prompt',
        items: [{ skillName: 'openspec-propose', source: '.codeassistant/skills/openspec-propose/SKILL.md' }],
      },
    });

    assert.deepEqual(result.body.availability.forms, ['opsx-colon', 'opsx-dash', 'skill-colon']);
    // Static tool catalog is always present alongside detection.
    const toolOptions = result.body.availability.toolOptions as Array<Record<string, unknown>>;
    assert.ok(toolOptions.some((o) => o.tool === 'Claude Code' && o.form === 'opsx-colon'));
    assert.ok(toolOptions.some((o) => o.tool === 'Cursor' && o.form === 'opsx-dash'));
    assert.ok(toolOptions.some((o) => o.tool === 'Kimi Code' && o.form === 'skill-colon'));
    assert.ok(toolOptions.some((o) => o.tool === 'SourceCraft Code Assistant' && o.form === 'opsx-dash'));
    assert.ok(toolOptions.some((o) => o.tool === 'Shared .agents' && o.form === 'skill-slash'));
    assert.ok(toolOptions.some((o) => o.tool === 'Codex' && o.form === 'skill-dollar'));
    // Existing transition field remains present.
    assert.deepEqual(result.body.availability.availableExpandedCommands, ['new', 'verify']);
  } finally {
    await runtime.close();
  }
});

test('availability route preserves both deliveries and partial workflow sets per tool', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('both-delivery-project');

  // Claude Code has commands (propose, sync) AND a skill (apply-change):
  // dual-delivery evidence must survive the API unchanged. OpenCode has only
  // the apply command: the sync workflow must have no command evidence.
  await mkdir(join(projectRoot, '.claude', 'commands', 'opsx'), { recursive: true });
  await writeFile(join(projectRoot, '.claude', 'commands', 'opsx', 'propose.md'), 'propose', 'utf8');
  await writeFile(join(projectRoot, '.claude', 'commands', 'opsx', 'sync.md'), 'sync', 'utf8');
  await mkdir(join(projectRoot, '.claude', 'skills', 'openspec-apply-change'), { recursive: true });
  await writeFile(
    join(projectRoot, '.claude', 'skills', 'openspec-apply-change', 'SKILL.md'),
    '# openspec-apply-change',
    'utf8'
  );
  await mkdir(join(projectRoot, '.opencode', 'commands'), { recursive: true });
  await writeFile(join(projectRoot, '.opencode', 'commands', 'opsx-apply.md'), 'apply', 'utf8');

  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');

    const byTool = new Map(
      (result.body.availability.integrations as Array<Record<string, unknown>>).map((i) => [
        i.tool,
        i,
      ])
    );

    // Both deliveries are preserved for Claude Code with command-first legacy fields.
    assert.deepEqual(byTool.get('Claude Code'), {
      tool: 'Claude Code',
      scope: 'project',
      delivery: 'both',
      form: 'opsx-colon',
      example: '/opsx:propose',
      source: '.claude/commands/opsx/propose.md',
      commands: {
        form: 'opsx-colon',
        items: [
          { workflowId: 'propose', source: '.claude/commands/opsx/propose.md' },
          { workflowId: 'sync', source: '.claude/commands/opsx/sync.md' },
        ],
      },
      skills: {
        form: 'skill-slash',
        items: [{ skillName: 'openspec-apply-change', source: '.claude/skills/openspec-apply-change/SKILL.md' }],
      },
    });

    // Partial workflow set: only the apply command is present for OpenCode.
    assert.deepEqual(byTool.get('OpenCode'), {
      tool: 'OpenCode',
      scope: 'project',
      delivery: 'commands',
      form: 'opsx-dash',
      example: '/opsx-propose',
      source: '.opencode/commands/opsx-apply.md',
      commands: {
        form: 'opsx-dash',
        items: [{ workflowId: 'apply', source: '.opencode/commands/opsx-apply.md' }],
      },
      skills: null,
    });
    const opencode = byTool.get('OpenCode') as { commands?: { items?: Array<{ workflowId: string }> } };
    assert.equal(opencode.commands?.items?.some((item) => item.workflowId === 'sync'), false);
  } finally {
    await runtime.close();
  }
});

test('availability route surfaces both skill-slash and skill-dollar for a shared .agents root', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('agents-ambiguity-project');

  // Only a shared `.agents` skill tree exists — the Codex target and the
  // vendor-neutral Shared `.agents` target are indistinguishable from the
  // artifact alone, so the API must surface both candidate forms.
  await mkdir(join(projectRoot, '.agents', 'skills', 'openspec-propose'), { recursive: true });
  await writeFile(
    join(projectRoot, '.agents', 'skills', 'openspec-propose', 'SKILL.md'),
    '# openspec-propose',
    'utf8'
  );

  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    assert.equal(result.body.availability.status, 'ready');

    const agents = (result.body.availability.integrations as Array<Record<string, unknown>>).find(
      (i) => i.tool === 'Shared .agents / Codex'
    );
    assert.deepEqual(agents, {
      tool: 'Shared .agents / Codex',
      scope: 'project',
      delivery: 'skills',
      form: 'skill-slash',
      example: '/openspec-propose or $openspec-propose',
      source: '.agents/skills/openspec-propose/SKILL.md',
      commands: null,
      skills: {
        form: 'skill-slash',
        alternateForms: ['skill-dollar'],
        items: [{ skillName: 'openspec-propose', source: '.agents/skills/openspec-propose/SKILL.md' }],
      },
      sharedSkillTarget: 'legacy',
    });

    // Two distinct forms: the frontend must open an explicit candidate menu
    // rather than performing a single-direct copy for `.agents` evidence.
    assert.deepEqual(result.body.availability.forms, ['skill-slash', 'skill-dollar']);
  } finally {
    await runtime.close();
  }
});

test('availability route exposes one merged Antigravity integration for an owned shared tree', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('antigravity-v1-11-project');
  await mkdir(join(projectRoot, '.agents', 'skills', 'openspec-propose'), { recursive: true });
  await mkdir(join(projectRoot, '.agents', 'workflows'), { recursive: true });
  await writeFile(
    join(projectRoot, '.agents', 'skills', 'openspec-propose', 'SKILL.md'),
    '# openspec-propose',
    'utf8'
  );
  await writeFile(join(projectRoot, '.agents', 'skills', '.openspec-target'), 'antigravity\n', 'utf8');
  await writeFile(join(projectRoot, '.agents', 'workflows', 'opsx-propose.md'), '# propose', 'utf8');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();
  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });
    const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
    assert.equal(result.response.status, 200);
    const integrations = result.body.availability.integrations as Array<Record<string, unknown>>;
    const antigravity = integrations.find((integration) => integration.tool === 'Antigravity');
    assert.ok(antigravity);
    assert.equal(antigravity.sharedSkillTarget, 'antigravity');
    assert.equal(antigravity.delivery, 'both');
    assert.equal(integrations.some((integration) => integration.tool === 'Shared .agents / Codex'), false);
  } finally {
    await runtime.close();
  }
});

// ── Per-project version status endpoints ────────────────────────────────────

test('GET /api/project-version-status reports detected generation versions, baseline, and per-project status', async () => {
  const configHome = await createTempDir('openspec-webui-pvs-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const upToDateRoot = await createProjectFixture('pvs-up-to-date-project');
  const updateAvailableRoot = await createProjectFixture('pvs-update-available-project');
  await writeSkillFile(upToDateRoot, '.claude/skills/openspec-propose', '1.3.1');
  await writeSkillFile(updateAvailableRoot, '.opencode/skills/openspec-propose', '1.2.0');
  await installFakeOpenSpecCommand({
    readyProjectRoots: new Set([upToDateRoot, updateAvailableRoot]),
    version: '1.3.1',
  });
  const versionSnapshotService = await createReadyVersionSnapshotService('1.3.1');
  const runtime = await startServer({ versionSnapshotService });

  try {
    let result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: upToDateRoot }),
    });
    assert.equal(result.response.status, 201);
    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: updateAvailableRoot }),
    });
    assert.equal(result.response.status, 201);

    // No X-Project-Id header and no explicit project context: the endpoint is
    // registry-global and must still resolve.
    const refreshed = await apiJson(runtime.baseUrl, '/api/project-version-status/refresh', { method: 'POST' });
    assert.equal(refreshed.response.status, 200);
    assert.equal(refreshed.body.currentCliVersion, '1.3.1');
    assert.equal(typeof refreshed.body.checkedAt, 'string');
    const refreshedEntries = refreshed.body.projects as Array<{
      path: string;
      generationVersion: string | null;
      currentVersion: string | null;
      status: string;
    }>;
    assert.deepEqual(
      refreshedEntries.map((entry) => [entry.path, entry.generationVersion, entry.currentVersion, entry.status]),
      [
        [upToDateRoot, '1.3.1', '1.3.1', 'up-to-date'],
        [updateAvailableRoot, '1.2.0', '1.3.1', 'update-available'],
      ]
    );

    // The GET endpoint returns the cached snapshot with the same entries.
    const cached = await apiJson(runtime.baseUrl, '/api/project-version-status');
    assert.equal(cached.response.status, 200);
    assert.equal(cached.body.currentCliVersion, '1.3.1');
    assert.equal(cached.body.projects.length, 2);
    assert.equal(cached.body.projects[0].path, upToDateRoot);
    assert.equal(cached.body.projects[1].path, updateAvailableRoot);
  } finally {
    await runtime.close();
  }
});

test('GET /api/project-version-status waits for the first check after startup', async () => {
  const configHome = await createTempDir('openspec-webui-pvs-startup-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const nonProjectRoot = await createTempDir('openspec-webui-pvs-startup-cwd-');
  const ready = await createReadyVersionSnapshotService('1.3.1');
  let loaded = false;
  const runtime = await startServer({
    cwd: nonProjectRoot,
    versionSnapshotService: {
      ...ready,
      getSnapshot: () => {
        const snapshot = ready.getSnapshot();
        if (!loaded) snapshot.tools.openspec.currentVersion = null;
        return snapshot;
      },
      refresh: async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        loaded = true;
        return ready.getSnapshot();
      },
    },
  });

  try {
    const result = await apiJson(runtime.baseUrl, '/api/project-version-status');
    assert.equal(result.response.status, 200);
    assert.equal(typeof result.body.checkedAt, 'string');
    assert.equal(result.body.currentCliVersion, '1.3.1');
  } finally {
    await runtime.close();
  }
});

test('GET /api/project-version-status derives 2.x statuses and machine skills from the update dry run', async () => {
  const configHome = await createTempDir('openspec-webui-pvs-v2-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const staleRoot = await createProjectFixture('pvs-v2-stale-project');
  const globalRoot = await createProjectFixture('pvs-v2-global-project');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([staleRoot, globalRoot]), version: '2.1.1' });
  process.env.UPDATE_DRY_RUN_OUTPUTS = JSON.stringify({
    [staleRoot]: JSON.stringify({
      changes: [{ path: '.agents/skills/openspec-propose/SKILL.md', action: 'update', tool: 'openspec' }],
      notes: [],
      failures: [],
    }),
    [globalRoot]: JSON.stringify({
      changes: [],
      notes: [{ code: 'global-skills', message: 'Global skills would be refreshed' }],
      failures: [],
    }),
  });
  const versionSnapshotService = await createReadyVersionSnapshotService('2.1.1');
  const runtime = await startServer({ versionSnapshotService });

  try {
    for (const path of [staleRoot, globalRoot]) {
      const result = await apiJson(runtime.baseUrl, '/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      assert.equal(result.response.status, 201);
    }

    const refreshed = await apiJson(runtime.baseUrl, '/api/project-version-status/refresh', { method: 'POST' });
    assert.equal(refreshed.response.status, 200);
    assert.deepEqual(refreshed.body.machineSkills, { status: 'update-available', editedFiles: [], unverifiedFiles: [] });
    assert.deepEqual(refreshed.body.projects, [
      { path: staleRoot, generationVersion: null, currentVersion: '2.1.1', status: 'update-available', changedFiles: 1 },
      { path: globalRoot, generationVersion: null, currentVersion: '2.1.1', status: 'up-to-date', changedFiles: 0 },
    ]);
  } finally {
    delete process.env.UPDATE_DRY_RUN_OUTPUTS;
    await runtime.close();
  }
});

test('GET /api/project-version-status returns an empty project list plus the current CLI baseline when no projects are registered', async () => {
  const configHome = await createTempDir('openspec-webui-pvs-empty-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const nonProjectRoot = await createTempDir('openspec-webui-pvs-empty-cwd-');
  const versionSnapshotService = await createReadyVersionSnapshotService('1.3.1');
  const runtime = await startServer({ cwd: nonProjectRoot, versionSnapshotService });

  try {
    const refreshed = await apiJson(runtime.baseUrl, '/api/project-version-status/refresh', { method: 'POST' });
    assert.equal(refreshed.response.status, 200);
    assert.equal(refreshed.body.currentCliVersion, '1.3.1');
    assert.equal(typeof refreshed.body.checkedAt, 'string');
    assert.deepEqual(refreshed.body.projects, []);

    const cached = await apiJson(runtime.baseUrl, '/api/project-version-status');
    assert.equal(cached.response.status, 200);
    assert.equal(cached.body.currentCliVersion, '1.3.1');
    assert.deepEqual(cached.body.projects, []);
  } finally {
    await runtime.close();
  }
});

test('POST /api/project-version-status/refresh recomputes statuses and isolates partial detection failures as unknown', async () => {
  const configHome = await createTempDir('openspec-webui-pvs-partial-cfg-');
  process.env.XDG_CONFIG_HOME = configHome;
  const healthyRoot = await createProjectFixture('pvs-healthy-project');
  const unreadableRoot = await createProjectFixture('pvs-unreadable-project');
  await writeSkillFile(healthyRoot, '.claude/skills/openspec-propose', '1.3.1');
  // A directory named SKILL.md cannot be read as a file (EISDIR), so detection
  // for this project deterministically fails and must degrade to unknown
  // without failing the response.
  await mkdir(join(unreadableRoot, '.claude', 'skills', 'openspec-propose', 'SKILL.md'), { recursive: true });
  await installFakeOpenSpecCommand({
    readyProjectRoots: new Set([healthyRoot, unreadableRoot]),
    version: '1.3.1',
  });
  const versionSnapshotService = await createReadyVersionSnapshotService('1.3.1');
  const runtime = await startServer({ versionSnapshotService });

  try {
    // The startup auto-refresh ran before registration, so the cached snapshot
    // reflects no projects; the manual refresh below must recompute for the
    // newly registered entries.
    const before = await apiJson(runtime.baseUrl, '/api/project-version-status');
    assert.equal(before.response.status, 200);
    assert.deepEqual(before.body.projects, []);

    let result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: healthyRoot }),
    });
    assert.equal(result.response.status, 201);
    result = await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: unreadableRoot }),
    });
    assert.equal(result.response.status, 201);

    const refreshed = await apiJson(runtime.baseUrl, '/api/project-version-status/refresh', { method: 'POST' });
    assert.equal(refreshed.response.status, 200);
    assert.equal(refreshed.body.currentCliVersion, '1.3.1');
    const entries = refreshed.body.projects as Array<{
      path: string;
      generationVersion: string | null;
      currentVersion: string | null;
      status: string;
    }>;
    assert.deepEqual(
      entries.map((entry) => [entry.path, entry.generationVersion, entry.currentVersion, entry.status]),
      [
        [healthyRoot, '1.3.1', '1.3.1', 'up-to-date'],
        [unreadableRoot, null, '1.3.1', 'unknown'],
      ]
    );
  } finally {
    await runtime.close();
  }
});

test('availability route reports project-only, global-only, and mixed skill scopes', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;

  const writeSkill = async (base: string, relDir: string) => {
    await mkdir(join(base, relDir, 'openspec-propose'), { recursive: true });
    await writeFile(join(base, relDir, 'openspec-propose', 'SKILL.md'), '# openspec-propose', 'utf8');
  };

  const scenarios = [
    { name: 'scope-project-only', project: true, global: false, expected: [['Claude Code', 'project', '.claude/skills/openspec-propose/SKILL.md']] },
    { name: 'scope-global-only', project: false, global: true, expected: [['Claude Code', 'global', '~/.claude/skills/openspec-propose/SKILL.md']] },
    {
      name: 'scope-mixed',
      project: true,
      global: true,
      expected: [
        ['Claude Code', 'project', '.claude/skills/openspec-propose/SKILL.md'],
        ['Claude Code', 'global', '~/.claude/skills/openspec-propose/SKILL.md'],
      ],
    },
  ] as const;

  for (const scenario of scenarios) {
    const projectRoot = await createProjectFixture(scenario.name);
    const homeDir = await createTempDir('openspec-webui-server-home-');
    if (scenario.project) await writeSkill(projectRoot, '.claude/skills');
    if (scenario.global) await writeSkill(homeDir, '.claude/skills');

    await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });
    const runtime = await startServer({ toolDetection: { homeDir, claudeConfigDir: undefined } });

    try {
      await apiJson(runtime.baseUrl, '/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: projectRoot }),
      });

      const result = await apiJson(runtime.baseUrl, '/api/commands/availability');
      assert.equal(result.response.status, 200);
      const integrations = result.body.availability.integrations as Array<Record<string, unknown>>;
      assert.deepEqual(
        integrations.map((i) => [i.tool, i.scope, i.source]),
        scenario.expected,
        scenario.name
      );
      assert.ok(!JSON.stringify(integrations).includes(homeDir), 'absolute home path must not leak');
      assert.deepEqual(result.body.availability.forms, ['skill-slash']);
    } finally {
      await runtime.close();
    }
  }
});

test('POST /api/path-status reports existence only for paths inside the active project', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('path-status-project');
  await mkdir(join(projectRoot, 'docs'), { recursive: true });
  await writeFile(join(projectRoot, 'docs', 'present.md'), '# present\n', 'utf8');

  const runtime = await startServer({ cwd: join(projectRoot, 'openspec') });

  try {
    const post = (body: unknown) => apiJson(runtime.baseUrl, '/api/path-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const present = join(projectRoot, 'docs', 'present.md');
    const missing = join(projectRoot, 'docs', 'missing.md');
    const escaping = `${projectRoot}/docs/../../outside.md`;
    const result = await post({ paths: [present, missing, '/etc/hosts', escaping] });

    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      statuses: { [present]: true, [missing]: false, '/etc/hosts': null, [escaping]: null },
    });

    const tooMany = await post({ paths: Array.from({ length: 201 }, (_, i) => `${projectRoot}/f${i}`) });
    assert.equal(tooMany.response.status, 400);

    const invalid = await post({ paths: 'nope' });
    assert.equal(invalid.response.status, 400);
  } finally {
    await runtime.close();
  }
});

test('GET /api/specs/:name returns the changes whose deltas touch the capability', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('relations-project');
  const archivedDelta = join(
    projectRoot,
    'openspec',
    'changes',
    'archive',
    '2024-12-01-initial-setup',
    'specs',
    'authentication'
  );
  await mkdir(archivedDelta, { recursive: true });
  await writeFile(
    join(archivedDelta, 'spec.md'),
    '## REMOVED Requirements\n\n### Requirement: Legacy login\n**Reason**: gone\n**Migration**: none\n',
    'utf8'
  );
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/specs/authentication');
    assert.equal(result.response.status, 200);
    const related = result.body.spec.relatedChanges as Array<Record<string, unknown>>;
    assert.deepEqual(
      related.map((entry) => [entry.name, entry.displayName, entry.isArchived, entry.archivedDate]),
      [
        ['add-login-feature', 'add-login-feature', false, null],
        ['2024-12-01-initial-setup', 'initial-setup', true, '2024-12-01'],
      ]
    );
    assert.deepEqual(related[1].counts, { removed: 1 });
    assert.ok(Object.keys(related[0].counts as object).length > 0);
  } finally {
    await runtime.close();
  }
});

test('GET /api/changes returns the created date and the touched specs of each change', async () => {
  const configHome = await createTempDir('openspec-webui-server-config-');
  process.env.XDG_CONFIG_HOME = configHome;
  const projectRoot = await createProjectFixture('timeline-project');
  const archived = join(projectRoot, 'openspec', 'changes', 'archive', '2026-12-10-add-auth');
  for (const capability of ['identity/user-auth', 'search']) {
    await mkdir(join(archived, 'specs', capability), { recursive: true });
    await writeFile(
      join(archived, 'specs', capability, 'spec.md'),
      '## ADDED Requirements\n\n### Requirement: Example\nIt SHALL work.\n',
      'utf8'
    );
  }
  await writeFile(join(archived, 'proposal.md'), '## Why\n\nTest\n', 'utf8');
  await writeFile(join(archived, '.openspec.yaml'), 'schema: spec-driven\ncreated: 2026-12-09\n', 'utf8');
  await installFakeOpenSpecCommand({ readyProjectRoots: new Set([projectRoot]) });

  const runtime = await startServer();

  try {
    await apiJson(runtime.baseUrl, '/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: projectRoot }),
    });

    const result = await apiJson(runtime.baseUrl, '/api/changes');
    assert.equal(result.response.status, 200);
    const change = (result.body.archived as Array<Record<string, unknown>>).find(
      (entry) => entry.name === '2026-12-10-add-auth'
    );
    assert.equal(change?.createdDate, '2026-12-09');
    assert.equal(change?.archivedDate, '2026-12-10');
    assert.deepEqual([...(change?.specNames as string[])].sort(), ['identity/user-auth', 'search']);
    assert.equal(change?.specDeltaCount, 2);

    const active = (result.body.active as Array<Record<string, unknown>>)[0];
    assert.equal(active.createdDate, null);
  } finally {
    await runtime.close();
  }
});

type SummaryPayload = {
  projectId: string;
  available: boolean;
  activeChanges: number;
  taskProgress: { done: number; total: number; percentage: number };
  lastActivity: string | null;
};

/** Collects `projects:summaries` pushes, which the ordered recorder skips. */
function createSummaryListener(ws: WebSocket) {
  const received: SummaryPayload[][] = [];
  const listeners = new Set<() => void>();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data)) as { type?: string; summaries?: SummaryPayload[] };
    if (message.type === 'projects:summaries' && message.summaries) {
      received.push(message.summaries);
      for (const listener of listeners) listener();
    }
  });
  return {
    waitFor(predicate: (summaries: SummaryPayload[]) => boolean, timeoutMs = 8_000): Promise<SummaryPayload[]> {
      const match = received.find(predicate);
      if (match) {
        return Promise.resolve(match);
      }
      return new Promise((resolvePromise, reject) => {
        const timer = setTimeout(() => {
          listeners.delete(check);
          reject(new Error(`Timed out waiting for a matching projects:summaries push after ${timeoutMs}ms`));
        }, timeoutMs);
        const check = () => {
          const found = received.find(predicate);
          if (found) {
            clearTimeout(timer);
            listeners.delete(check);
            resolvePromise(found);
          }
        };
        listeners.add(check);
      });
    },
  };
}

async function addProject(baseUrl: string, path: string): Promise<string> {
  const result = await apiJson(baseUrl, '/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  assert.ok(result.response.status === 200 || result.response.status === 201);
  return result.body.project.id as string;
}

test('GET /api/git-status reports each project\'s own repository', async () => {
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-git-cfg-');
  const withGit = await createProjectFixture('git-project');
  const withoutGit = await createProjectFixture('plain-project');
  execFileSync('git', ['init', '-q', '-b', 'trunk'], { cwd: withGit });
  const runtime = await startServer();

  try {
    const read = async (id: string) =>
      (await apiJson(runtime.baseUrl, '/api/git-status', { headers: { 'X-Project-Id': id } })).body;
    const gitId = await addProject(runtime.baseUrl, withGit);
    const plainId = await addProject(runtime.baseUrl, withoutGit);

    const state = await read(gitId);
    assert.equal(state.kind, 'repository');
    assert.equal(state.branch, 'trunk');
    assert.ok(state.fileCount > 0);
    assert.deepEqual(await read(plainId), { kind: 'none' });
  } finally {
    await runtime.close();
  }
});

test('GET /api/git-status lists worktrees and, for a dedicated Store checkout, each one\'s binding', async () => {
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-git-cfg-');
  // Native real paths: long names on Windows, as Git and the OpenSpec CLI report them.
  const project = realpathSync.native(await createProjectFixture('worktree-project'));
  const gitArgs = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false'];
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: project });
  execFileSync('git', [...gitArgs, 'add', '-A'], { cwd: project });
  execFileSync('git', [...gitArgs, 'commit', '-q', '-m', 'init'], { cwd: project });
  const feature = join(realpathSync.native(await createTempDir('openspec-webui-worktree-')), 'feature');
  execFileSync('git', ['worktree', 'add', '-q', '-b', 'feature', feature], { cwd: project });
  const runtime = await startServer();

  try {
    const id = await addProject(runtime.baseUrl, project);
    const read = async () => (await apiJson(runtime.baseUrl, '/api/git-status', { headers: { 'X-Project-Id': id } })).body;

    // A plain project: worktrees without bindings.
    const plain = await read();
    assert.deepEqual(
      plain.worktrees.map((worktree: { path: string; branch: string; current: boolean }) => [worktree.path, worktree.branch, worktree.current]),
      [[project, 'main', true], [feature, 'feature', false]],
    );
    assert.equal(plain.worktrees.some((worktree: object) => 'storeCheckout' in worktree), false);

    // Declare a dedicated Store checkout and bind only the main worktree.
    const checkout = realpathSync.native(await createTempDir('openspec-webui-store-checkout-'));
    const config = join(project, 'openspec', 'config.yaml');
    await writeFile(config, `${await readFile(config, 'utf8')}store:\n  id: team\n  checkout: dedicated\n`);
    await mkdir(join(project, 'openspec', '.local'), { recursive: true });
    await writeFile(
      join(project, 'openspec', '.local', 'store-checkout.yaml'),
      `version: 1\nstore: team\npath: ${checkout}\nproject: ${project}\n`,
    );
    // The server picks up the config change through its watcher.
    for (let attempt = 0; attempt < 50 && (await read()).worktrees?.[0]?.storeCheckout === undefined; attempt += 1) {
      await new Promise((resolveWait) => setTimeout(resolveWait, 100));
    }

    const dedicated = await read();
    assert.deepEqual(
      dedicated.worktrees.map((worktree: { storeCheckout?: unknown }) => worktree.storeCheckout),
      [{ state: 'bound', path: checkout }, { state: 'unbound' }],
    );
  } finally {
    await runtime.close();
  }
});

test('project summaries API lists every registered project without a project header', async () => {
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-server-config-');
  const alphaRoot = await createProjectFixture('alpha-project');
  const betaRoot = await createProjectFixture('beta-project');
  const runtime = await startServer();

  try {
    let result = await apiJson(runtime.baseUrl, '/api/project-summaries');
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body.summaries, []);

    const alphaId = await addProject(runtime.baseUrl, alphaRoot);
    const betaId = await addProject(runtime.baseUrl, betaRoot);

    result = await apiJson(runtime.baseUrl, '/api/project-summaries');
    const summaries = result.body.summaries as SummaryPayload[];
    assert.deepEqual(summaries.map((summary) => summary.projectId), [alphaId, betaId]);
    for (const summary of summaries) {
      assert.equal(summary.available, true);
      assert.equal(summary.activeChanges, 1, 'the archived fixture change is not counted');
      assert.ok(summary.taskProgress.total > 0);
    }

    const removed = await apiJson(runtime.baseUrl, `/api/projects/${betaId}`, { method: 'DELETE' });
    assert.equal(removed.response.status, 200);
    result = await apiJson(runtime.baseUrl, '/api/project-summaries');
    assert.deepEqual((result.body.summaries as SummaryPayload[]).map((summary) => summary.projectId), [alphaId]);
  } finally {
    await runtime.close();
  }
});

test('a task checked in one project is pushed to a client bound to another project', async () => {
  process.env.XDG_CONFIG_HOME = await createTempDir('openspec-webui-server-config-');
  const alphaRoot = await createProjectFixture('alpha-project');
  const betaRoot = await createProjectFixture('beta-project');
  const runtime = await startServer();
  let client: Awaited<ReturnType<typeof openWsClient>> | undefined;

  try {
    const alphaId = await addProject(runtime.baseUrl, alphaRoot);
    const betaId = await addProject(runtime.baseUrl, betaRoot);

    client = await openWsClient(runtime.baseUrl);
    const summaries = createSummaryListener(client.ws);
    await client.recorder.nextMessage(); // connection:init
    sendWsJson(client.ws, { type: 'project:bind', projectId: alphaId });
    assertProjectBoundMessage(await client.recorder.nextMessage(), alphaId, 'Alpha Project');

    const before = (await apiJson(runtime.baseUrl, '/api/project-summaries')).body.summaries as SummaryPayload[];
    const betaBefore = before.find((summary) => summary.projectId === betaId);
    assert.ok(betaBefore);

    const tasksPath = join(betaRoot, 'openspec', 'changes', 'add-login-feature', 'tasks.md');
    const tasks = await readFile(tasksPath, 'utf8');
    assert.ok(tasks.includes('- [ ]'), 'fixture has an open task');
    await writeFile(tasksPath, tasks.replace('- [ ]', '- [x]'), 'utf8');

    const pushed = await summaries.waitFor((list) =>
      list.find((summary) => summary.projectId === betaId)?.taskProgress.done === betaBefore.taskProgress.done + 1
    );
    assert.equal(pushed.find((summary) => summary.projectId === alphaId)?.activeChanges, 1);
  } finally {
    client?.ws.close();
    await runtime.close();
  }
});
