import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { OpenSpecData } from '../../parser/index.js';
import { parseSpec, parseChangeByName, searchOpenSpec } from '../../parser/index.js';
import { buildSpecRelatedChanges } from '../../parser/spec-relations.js';
import {
  normalizePointerStore,
  normalizeReferenceStoreIds,
} from '../../parser/project.js';
import {
  inspectCommandAvailability,
  type CommandAvailability,
} from '../openspec-config.js';
import { execOpenSpec } from '../openspec-cli.js';
import { checkPathStatuses, parsePathStatusBody, PathStatusRequestError } from '../path-status.js';
import { getSupportedToolOptions, type ToolIntegrationDetectionDependencies } from '../tool-integration-detection.js';
import { TOOL_COMPATIBILITY_REFERENCE } from '../tool-compatibility-reference.js';
import {
  ProjectRegistryError,
  createNoActiveProjectError,
  createStructuredApiError,
  type ProjectRegistry,
} from '../project-registry.js';
import { createGitStatusReader } from '../git-status.js';
import type { VersionSnapshotService } from '../version-status.js';
import type { ProjectVersionStatusService } from '../project-version-status.js';
import type { StoreDiscoveryService } from '../store-discovery.js';
import type { ProjectSummaryService } from '../project-summaries.js';
import { readFile } from 'fs/promises';
import { parseConfigYaml, readConfigKeyLine, resolveRootConfigPath } from '../../parser/config-yaml.js';
import { readLifecycleActions } from '../lifecycle-actions.js';
import { readPresetContext } from '../preset-context.js';
import { readStoreCheckout } from '../store-checkout.js';
import { readPlanningRootConfig } from '../planning-root-config.js';
import { readWorktreeBindings } from '../worktree-store-checkout.js';
import type {
  ValidationItem,
  ValidationItemSeverity,
  ValidationItemStatus,
  ValidationItemType,
  ValidationResult,
  ValidationErrorContext,
  PointerStoreCheckout,
} from '../../shared/types.js';
import { readdirSync, statSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { homedir } from 'os';

interface RegisterApiRoutesOptions {
  registry: Pick<
    ProjectRegistry,
    | 'addProject'
    | 'activateProject'
    | 'ensureSession'
    | 'getData'
    | 'getActiveData'
    | 'getActiveOpenSpecPath'
    | 'getActiveProject'
    | 'getActiveProjectRoot'
    | 'getCommandAvailabilityCache'
    | 'getOpenSpecPath'
    | 'getProjectRoot'
    | 'listProjects'
    | 'removeProject'
    | 'setCommandAvailabilityCache'
  >;
  versionSnapshotService: Pick<VersionSnapshotService, 'getSnapshot' | 'refresh'>;
  projectVersionStatusService: Pick<ProjectVersionStatusService, 'getSnapshot' | 'refresh'>;
  storeDiscoveryService: StoreDiscoveryService;
  /** Registry-global progress summaries; the route answers with none when absent. */
  projectSummaryService?: Pick<ProjectSummaryService, 'getSummaries'>;
  onProjectRemoved?: (removedProjectId: string, nextProjectId: string | null) => Promise<void> | void;
  /** Called after a project is added or removed, e.g. to re-sync summaries. */
  onProjectsChanged?: () => Promise<void> | void;
  /** Optional home / Claude config seams for global skill detection (tests). */
  toolDetection?: Pick<ToolIntegrationDetectionDependencies, 'homeDir' | 'claudeConfigDir'>;
}

interface AddProjectRequestBody {
  path?: string;
}

export interface ValidationOptions {
  strict?: boolean;
  concurrency?: number | null;
}

export interface NormalizedValidationOptions {
  strict: boolean;
  concurrency: number | null;
}

export function normalizeValidationOptions(value: unknown): NormalizedValidationOptions {
  const defaults: NormalizedValidationOptions = { strict: true, concurrency: null };

  if (!value || typeof value !== 'object') {
    return defaults;
  }

  const candidate = value as Partial<ValidationOptions>;

  return {
    strict: typeof candidate.strict === 'boolean' ? candidate.strict : defaults.strict,
    concurrency:
      typeof candidate.concurrency === 'number' && Number.isInteger(candidate.concurrency) && candidate.concurrency > 0
        ? candidate.concurrency
        : defaults.concurrency,
  };
}

export function buildValidationArgs(options: NormalizedValidationOptions): string[] {
  const args = ['validate', '--all'];

  if (options.strict) {
    args.push('--strict');
  }

  if (options.concurrency !== null) {
    args.push('--concurrency', String(options.concurrency));
  }

  args.push('--json');

  return args;
}

export function buildValidationCommandString(args: string[]): string {
  return `openspec ${args.join(' ')}`;
}

export interface ProjectRelationshipFacts {
  pointerStoreId: string | null;
  pointerStoreCheckout: PointerStoreCheckout | null;
  referenceStoreIds: string[];
}

const NO_RELATIONSHIP_FACTS: ProjectRelationshipFacts = {
  pointerStoreId: null,
  pointerStoreCheckout: null,
  referenceStoreIds: [],
};

/**
 * Derive read-only Store relationship facts from a project root's
 * `openspec/config.yaml` (or `config.yml`). Invalid or missing optional
 * shapes degrade to null/empty without invalidating the project. Never writes
 * planning data.
 */
export async function deriveProjectRelationshipFacts(
  projectRoot: string
): Promise<ProjectRelationshipFacts> {
  const configPath = await resolveRootConfigPath(projectRoot);
  if (!configPath) {
    return { ...NO_RELATIONSHIP_FACTS };
  }

  try {
    const configContent = await readFile(configPath, 'utf-8');
    const config = parseConfigYaml(configContent);
    if (config.status === 'invalid') {
      return { ...NO_RELATIONSHIP_FACTS };
    }

    const parsed = (config.value ?? {}) as {
      store?: unknown;
      references?: unknown;
    };

    const pointerStore = normalizePointerStore(parsed.store);
    return {
      pointerStoreId: pointerStore?.id ?? null,
      pointerStoreCheckout: pointerStore?.checkout ?? null,
      referenceStoreIds: normalizeReferenceStoreIds(parsed.references),
    };
  } catch {
    return { ...NO_RELATIONSHIP_FACTS };
  }
}

/**
 * Register API routes
 */
export async function registerApiRoutes(
  fastify: FastifyInstance,
  options: RegisterApiRoutesOptions
) {
  const {
    registry,
    versionSnapshotService,
    projectVersionStatusService,
    storeDiscoveryService,
    projectSummaryService,
    onProjectRemoved,
    onProjectsChanged,
    toolDetection,
  } = options;

  const gitStatusReader = createGitStatusReader();

  async function notifyProjectsChanged() {
    try {
      await onProjectsChanged?.();
    } catch (error) {
      console.warn('Failed to sync project summaries:', error);
    }
  }

  function readProjectIdHeader(request: FastifyRequest): string | null {
    const rawValue = request.headers['x-project-id'];

    if (Array.isArray(rawValue)) {
      const first = rawValue.find((value) => typeof value === 'string' && value.trim().length > 0);
      return first?.trim() ?? null;
    }

    if (typeof rawValue === 'string' && rawValue.trim()) {
      return rawValue.trim();
    }

    return null;
  }

  async function getCommandAvailability(projectId: string | null) {
    const resolvedProjectId = projectId ?? registry.getActiveProject()?.id ?? null;
    const projectRoot = resolvedProjectId ? registry.getProjectRoot(resolvedProjectId) : registry.getActiveProjectRoot();
    if (!projectRoot) {
      return {
        status: 'unavailable',
        profile: null,
        workflows: [],
        delivery: null,
        skillsScope: null,
        copilotCloud: false,
        integrations: [],
        forms: [],
        toolOptions: getSupportedToolOptions(),
        availableExpandedCommands: [],
        error: 'No active project selected',
      } satisfies CommandAvailability;
    }

    const availability = await inspectCommandAvailability(projectRoot, undefined, toolDetection);

    if (availability.status === 'ready') {
      registry.setCommandAvailabilityCache(availability, resolvedProjectId);
      return availability;
    }

    return registry.getCommandAvailabilityCache(resolvedProjectId) ?? availability;
  }

  function sendProjectRegistryError(reply: FastifyReply, error: unknown, fallbackMessage: string) {
    if (error instanceof ProjectRegistryError) {
      return reply.status(error.statusCode).send(error.toResponseBody());
    }

    const message = error instanceof Error ? error.message : fallbackMessage;
    return reply
      .status(500)
      .send(createStructuredApiError('ACTIVATION_FAILED', message));
  }

  async function resolveProjectContext(request: FastifyRequest, reply: FastifyReply): Promise<{
    projectId: string;
    data: OpenSpecData;
    openspecPath: string;
    projectRoot: string;
  } | null> {
    const headerProjectId = readProjectIdHeader(request);
    const projectId = headerProjectId ?? registry.getActiveProject()?.id ?? null;

    if (!projectId) {
      void reply.status(503).send(createNoActiveProjectError().toResponseBody());
      return null;
    }

    try {
      const session = await registry.ensureSession(projectId);
      return {
        projectId,
        data: session.data,
        openspecPath: session.openspecPath,
        projectRoot: session.projectRoot,
      };
    } catch (error) {
      sendProjectRegistryError(reply, error, 'Failed to resolve project context');
      return null;
    }
  }

  // List projects
  fastify.get('/api/projects', async () => {
    const projects = registry.listProjects();
    const projectsWithRelationships = await Promise.all(
      projects.map(async (entry) => ({
        ...entry,
        ...(await deriveProjectRelationshipFacts(entry.path)),
      }))
    );

    return {
      projects: projectsWithRelationships,
      activeProjectId: registry.getActiveProject()?.id ?? null,
    };
  });

  // Live progress of every registered project (registry-global; no X-Project-Id)
  fastify.get('/api/project-summaries', async () => ({
    summaries: projectSummaryService ? await projectSummaryService.getSummaries() : [],
  }));

  // Read-only Store discovery (machine-global; does not require X-Project-Id)
  fastify.get('/api/stores', async () => {
    const result = await storeDiscoveryService.listStores();
    return result;
  });

  // Static ecosystem reference; intentionally independent of project context.
  fastify.get('/api/tool-reference', async () => TOOL_COMPATIBILITY_REFERENCE);

  // Add or reactivate a project
  fastify.post<{ Body: AddProjectRequestBody }>('/api/projects', async (request, reply) => {
    const projectPath = request.body?.path?.trim();
    if (!projectPath) {
      return reply.status(400).send(createStructuredApiError('INVALID_PROJECT_PATH', 'Project path is required'));
    }

    try {
      const result = await registry.addProject(projectPath);
      await notifyProjectsChanged();
      const relationships = await deriveProjectRelationshipFacts(result.entry.path);

      return reply.status(result.status === 'created' ? 201 : 200).send({
        project: {
          ...result.entry,
          ...relationships,
        },
        activeProjectId: result.entry.id,
      });
    } catch (error) {
      return sendProjectRegistryError(reply, error, 'Failed to add project');
    }
  });

  // Remove a project
  fastify.delete<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
    try {
      const result = await registry.removeProject(request.params.id);

      await onProjectRemoved?.(result.removed.id, result.activeProjectId);
      await notifyProjectsChanged();

      return {
        removedProjectId: result.removed.id,
        activeProjectId: result.activeProjectId,
      };
    } catch (error) {
      return sendProjectRegistryError(reply, error, 'Failed to remove project');
    }
  });

  // Activate a project
  fastify.post<{ Params: { id: string } }>(
    '/api/projects/:id/activate',
    async (request, reply) => {
      try {
        const result = await registry.activateProject(request.params.id);

        return {
          project: result.entry,
          activeProjectId: result.entry.id,
        };
      } catch (error) {
        return sendProjectRegistryError(reply, error, 'Failed to activate project');
      }
    }
  );

  // Get project info
  fastify.get('/api/project', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return { project: context.data.project };
  });

  // Lifecycle actions the CLI resolves for the project (OpenSpec 2.3.0+)
  fastify.get('/api/lifecycle-actions', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return readLifecycleActions(context.projectRoot);
  });

  // The context new changes get, with the default preset's merged in (OpenSpec 2.4.0+)
  fastify.get('/api/preset-context', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return readPresetContext(context.projectRoot);
  });

  // Where a dedicated `store:` checkout resolves for the project (OpenSpec 2.4.0+)
  // A pointer project's planning root (its Store) and that root's parsed config
  fastify.get('/api/planning-root-config', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const { pointerStoreId, pointerStoreCheckout } = context.data.project;
    // Only a valid pointer plans elsewhere; skip the CLI for everything else.
    if (!pointerStoreId || pointerStoreCheckout === 'invalid') {
      return { status: 'unavailable' };
    }
    return readPlanningRootConfig(context.projectRoot);
  });

  fastify.get('/api/store-checkout', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return readStoreCheckout(context.projectRoot);
  });

  // Get all specs
  fastify.get('/api/specs', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return {
      specs: context.data.specs.map((s) => ({
        name: s.name,
        path: s.path,
        lastModified: s.lastModified,
      })),
    };
  });

  // Get single spec
  fastify.get<{ Params: { name: string } }>('/api/specs/:name', async (request, reply) => {
    const { name } = request.params;
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const result = await parseSpec(context.openspecPath, name);

    if (!result.data) {
      return reply.status(404).send({ error: result.errors[0] || 'Spec not found' });
    }

    return {
      spec: {
        ...result.data,
        relatedChanges: buildSpecRelatedChanges(result.data.name, context.data.changes),
      },
    };
  });

  // Get all changes
  fastify.get('/api/changes', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return {
      active: context.data.changes.active.map(summarizeChange),
      archived: context.data.changes.archived.map(summarizeChange),
    };
  });

  // Get single change
  fastify.get<{ Params: { name: string } }>('/api/changes/:name', async (request, reply) => {
    const { name } = request.params;
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const result = await parseChangeByName(context.openspecPath, name);

    if (!result.data) {
      return reply.status(404).send({ error: result.errors[0] || 'Change not found' });
    }

    return { change: result.data };
  });

  // Get stats
  fastify.get('/api/stats', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    return { stats: context.data.stats };
  });

  // Get local OpenSpec command availability
  fastify.get('/api/commands/availability', async (request, reply) => {
    const projectId = readProjectIdHeader(request) ?? registry.getActiveProject()?.id ?? null;
    if (projectId) {
      try {
        await registry.ensureSession(projectId);
      } catch (error) {
        return sendProjectRegistryError(reply, error, 'Failed to inspect command availability');
      }
    }

    const availability = await getCommandAvailability(projectId);
    return { availability };
  });

  fastify.get('/api/version-status', async () => versionSnapshotService.getSnapshot());
  fastify.post('/api/version-status/refresh', async () => versionSnapshotService.refresh());

  // Registry-global per-project version status. Unlike the project-scoped
  // routes above, these never resolve the active-project header/context: they
  // reflect every registered project and work without an X-Project-Id header.
  fastify.get('/api/project-version-status', async () => {
    // The UI reads this once per page load, so a load right after startup must
    // wait for the first check (refresh() joins the running one).
    const snapshot = projectVersionStatusService.getSnapshot();
    return snapshot.checkedAt === null ? projectVersionStatusService.refresh() : snapshot;
  });
  fastify.post('/api/project-version-status/refresh', async () => projectVersionStatusService.refresh());

  // Search
  fastify.get<{ Querystring: { q: string } }>('/api/search', async (request, reply) => {
    const { q } = request.query;

    if (!q || q.length < 2) {
      return { results: [] };
    }

    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const results = searchOpenSpec(context.data, q);
    return { results };
  });

  // Read-only Git state of the project's repository
  fastify.get('/api/git-status', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const state = await gitStatusReader.read(context.projectRoot);
    const { pointerStoreId, pointerStoreCheckout } = context.data.project;
    // Each worktree of a dedicated Store checkout needs a checkout of its own.
    if (state.kind !== 'repository' || pointerStoreCheckout !== 'dedicated' || !pointerStoreId) {
      return state;
    }
    return {
      ...state,
      worktrees: await readWorktreeBindings(state.worktrees, {
        repoRoot: state.root,
        projectRoot: context.projectRoot,
        storeId: pointerStoreId,
      }),
    };
  });

  // Report whether Markdown link targets exist (existence only, project-scoped)
  fastify.post('/api/path-status', async (request, reply) => {
    let paths: string[];
    try {
      paths = parsePathStatusBody(request.body);
    } catch (error) {
      if (error instanceof PathStatusRequestError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }

    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const statuses = await checkPathStatuses(paths, [context.projectRoot, dirname(context.openspecPath)]);
    return { statuses };
  });

  // Run validation for the active project
  fastify.post('/api/validate', async (request, reply) => {
    const context = await resolveProjectContext(request, reply);
    if (!context) {
      return reply;
    }

    const options = normalizeValidationOptions(request.body);
    const result = await runValidation(context.projectRoot, options);
    return result;
  });

  // Browse filesystem directories
  fastify.get<{ Querystring: { path?: string } }>('/api/fs/browse', async (request) => {
    const requestedPath = request.query.path?.trim() || homedir();
    const absolutePath = resolve(requestedPath);

    if (!existsSync(absolutePath)) {
      return { path: absolutePath, parent: null, dirs: [], error: 'Directory not found' };
    }

    try {
      const stat = statSync(absolutePath);
      if (!stat.isDirectory()) {
        return { path: absolutePath, parent: null, dirs: [], error: 'Not a directory' };
      }

      const entries = readdirSync(absolutePath, { withFileTypes: true });
      const dirs = entries
        .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((e) => ({
          name: e.name,
          path: join(absolutePath, e.name),
          hasOpenSpec: existsSync(join(absolutePath, e.name, 'openspec')),
        }));

      const parentPath = dirname(absolutePath);
      const isRoot = parentPath === absolutePath;

      return { path: absolutePath, parent: isRoot ? null : parentPath, dirs };
    } catch {
      return { path: absolutePath, parent: null, dirs: [], error: 'Permission denied' };
    }
  });
}

/**
 * Execute `openspec validate --all [--strict] [--concurrency n] --json` in the
 * project root and normalize the output into a ValidationResult.
 *
 * Three outcome paths:
 * 1. CLI exits 0 with valid JSON → status 'passed' or 'failed' (from JSON)
 * 2. CLI exits non-0 with valid JSON → status 'passed' or 'failed' (from JSON)
 * 3. CLI exits non-0 with unparseable output → structured API error thrown
 */
async function runValidation(
  projectRoot: string,
  options: NormalizedValidationOptions = { strict: true, concurrency: null }
): Promise<ValidationResult> {
  const args = buildValidationArgs(options);
  const commandString = buildValidationCommandString(args);
  const { stdout, stderr, exitCode } = await execValidate(projectRoot, args);

  const parsed = tryParseValidationJson(stdout);

  if (parsed) {
    return attachConfigItemLocations(normalizeValidationResult(parsed, stderr, exitCode), parsed, projectRoot);
  }

  // True execution failure — cannot normalize CLI output
  throw createStructuredApiError(
    'ACTIVATION_FAILED',
    `Validation command failed with exit code ${exitCode ?? 'null'}: ${stderr || stdout || 'unknown error'}`,
    {
      command: commandString,
      exitCode: exitCode ?? null,
      stderr,
    } satisfies ValidationErrorContext as Record<string, unknown>,
  );
}

function execValidate(
  projectRoot: string,
  args: string[] = ['validate', '--all', '--strict', '--json']
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolve) => {
    execOpenSpec(
      args,
      { cwd: projectRoot, timeout: 120_000 },
      (error, stdout, stderr) => {
        if (error && error.code === 'ENOENT') {
          resolve({ stdout: '', stderr: 'openspec command not found', exitCode: null });
          return;
        }
        resolve({
          stdout: stdout ?? '',
          stderr: (stderr ?? '').trim(),
          exitCode: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
        });
      }
    );
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function tryParseValidationJson(stdout: string): any | null {
  try {
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeValidationResult(
  raw: any,
  stderr: string,
  exitCode: number | null
): ValidationResult {
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: ValidationItem[] = rawItems.map(normalizeValidationItem);

  const failedItems = items.filter((item) => item.status === 'failed');
  const issueItems = items.filter((item) => item.issueCount > 0 || item.issues.length > 0);
  const statusCounts = createEmptyValidationStatusCounts();
  const severityCounts = createEmptyValidationSeverityCounts();

  for (const item of items) {
    statusCounts[item.status] += 1;
    for (const issue of item.issues) {
      severityCounts[issue.level] += 1;
    }
  }

  const summary = {
    totalItems: items.length,
    passed: statusCounts.passed,
    failed: failedItems.length,
    issueItems: issueItems.length,
    statusCounts,
    severityCounts,
  };

  return {
    status: failedItems.length > 0 ? 'failed' : 'passed',
    items,
    failedItems,
    issueItems,
    summary,
    runAt: new Date().toISOString(),
  };
}

/**
 * Give config items (OpenSpec 2.3.0+ reports `lifecycle` this way) the config
 * file of the validated root and the line of the key they report on. The CLI's
 * `root.path` names the Store root when the project points to one.
 */
export async function attachConfigItemLocations(
  result: ValidationResult,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw: any,
  projectRoot: string,
): Promise<ValidationResult> {
  if (!result.items.some((item) => item.type === 'config')) {
    return result;
  }
  const root = typeof raw?.root?.path === 'string' && raw.root.path.length > 0 ? raw.root.path : projectRoot;
  const filePath = (await resolveRootConfigPath(root)) ?? join(root, 'openspec', 'config.yaml');
  const located = new Map<ValidationItem, ValidationItem>();
  for (const item of result.items) {
    if (item.type === 'config') {
      located.set(item, { ...item, filePath, line: await readConfigKeyLine(filePath, item.id) });
    }
  }
  const relocate = (item: ValidationItem) => located.get(item) ?? item;
  return {
    ...result,
    items: result.items.map(relocate),
    failedItems: result.failedItems.map(relocate),
    issueItems: result.issueItems.map(relocate),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeValidationItem(raw: any): ValidationItem {
  const rawIssues = Array.isArray(raw.issues) ? raw.issues : [];
  const issues = rawIssues.map(normalizeValidationIssue);
  const valid = raw.valid === true;

  return {
    id: typeof raw.id === 'string' ? raw.id : 'unknown',
    name: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : 'unknown',
    type: normalizeValidationItemType(raw.type),
    valid,
    status: deriveValidationItemStatus(valid, issues),
    issueCount: issues.length,
    issues,
  };
}

function createEmptyValidationStatusCounts(): Record<ValidationItemStatus, number> {
  return {
    passed: 0,
    info: 0,
    warning: 0,
    failed: 0,
  };
}

function createEmptyValidationSeverityCounts(): Record<ValidationItemSeverity, number> {
  return {
    ERROR: 0,
    WARNING: 0,
    INFO: 0,
  };
}

function deriveValidationItemStatus(
  valid: boolean,
  issues: Array<{ level: ValidationItemSeverity }>
): ValidationItemStatus {
  if (issues.some((issue) => issue.level === 'ERROR')) {
    return 'failed';
  }

  if (issues.some((issue) => issue.level === 'WARNING')) {
    return 'warning';
  }

  if (issues.some((issue) => issue.level === 'INFO')) {
    return 'info';
  }

  return valid ? 'passed' : 'failed';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeValidationIssue(raw: any) {
  return {
    level: normalizeValidationSeverity(raw.level),
    path: typeof raw.path === 'string' ? raw.path : '',
    message: typeof raw.message === 'string' ? raw.message : '',
  };
}

function normalizeValidationSeverity(value: unknown): ValidationItemSeverity {
  if (typeof value === 'string') {
    const upper = value.toUpperCase();
    if (upper === 'ERROR' || upper === 'WARNING' || upper === 'INFO') {
      return upper;
    }
  }
  return 'ERROR';
}

function normalizeValidationItemType(value: unknown): ValidationItemType {
  if (value === 'spec' || value === 'change') return value;
  if (value === 'project') return 'project';
  if (value === 'config') return 'config';
  return 'unknown';
}

/**
 * Create a summary of a change for list views
 */
function summarizeChange(change: OpenSpecData['changes']['active'][0]) {
  return {
    name: change.name,
    path: change.path,
    isArchived: change.isArchived,
    archivedDate: change.archivedDate,
    lastModified: change.lastModified,
    taskProgress: change.taskProgress,
    specDeltaCount: change.specDeltas.length,
    hasProposal: change.proposal !== null,
    hasDesign: change.design !== null,
    fileCount: change.files.length,
    groupCount: change.fileGroups.length,
    otherFileCount: change.otherFileCount,
  };
}
