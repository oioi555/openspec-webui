// OpenSpec Data Types

export interface Project {
  name: string;
  description: string;
  path: string;
  content: string;
  planningContext: PlanningContext;
  legacyProjectDoc: LegacyProjectDoc | null;
  migrationState: ProjectMigrationState;
  /**
   * Read-only Store relationship facts derived from `openspec/config.yaml`.
   * `pointerStoreId` is the `store:` pointer target (externalized planning).
   * `pointerStoreCheckout` is its checkout mode (OpenSpec 2.4.0+ map form):
   * `shared` for a plain id, `invalid` for a map the CLI rejects, null when
   * no `store:` is declared.
   * `referenceStoreIds` are the `references:` read-only context targets.
   * These are never used to create or modify planning data.
   */
  pointerStoreId: string | null;
  pointerStoreCheckout: PointerStoreCheckout | null;
  referenceStoreIds: string[];
}

export type PointerStoreCheckout = 'shared' | 'dedicated' | 'invalid';

export interface PlanningContextSource {
  path: string;
  type: 'config';
}

export interface PlanningContextRule {
  label: string;
  value: string;
}

export interface PlanningContextSection {
  artifactId: string;
  title: string;
  content: string;
  items: PlanningContextRule[];
}

export interface ParsedPlanningContext {
  source: PlanningContextSource;
  status: 'parsed';
  aiContext: string;
  artifactRules: PlanningContextSection[];
  workflowSchema: string;
  /** 1-based lines of the top-level config keys that are present. */
  keyLines: Partial<Record<'context' | 'rules' | 'operations' | 'schema' | 'lifecycle' | 'presets', number>>;
  /** Preset collections linked under `presets:` (OpenSpec 2.4.0+), read leniently. */
  presetLinks: PresetLink[];
  /** `operations:` guidance OpenSpec reads, `apply` then `archive`, each with at least one line. */
  operationGuidance: OperationGuidance[];
}

/** Advisory guidance for how agents carry out one operation, from `operations.<op>.guidance`. */
export interface OperationGuidance {
  operation: 'apply' | 'archive';
  guidance: string[];
}

/** One `presets:` entry: a git repo pinned to a commit, or a folder relative to the config. */
export type PresetLink =
  | { kind: 'repo'; repo: string; sha: string; use: string[] }
  | { kind: 'path'; path: string; use: string[] };

export interface InvalidPlanningContext {
  source: PlanningContextSource;
  status: 'invalid';
  rawConfig: string;
  parseErrors: string[];
  /** 1-based line of the first parse error, when known. */
  firstErrorLine: number | null;
}

export type PlanningContext = ParsedPlanningContext | InvalidPlanningContext;

export type LifecycleActionMode = 'auto' | 'suggest';

/** One action configured for a lifecycle hook, as `openspec lifecycle actions` reports it. */
export interface LifecycleAction {
  id: string;
  mode: LifecycleActionMode;
  title: string;
  description?: string;
  instructions: string;
}

export interface LifecycleHookActions {
  hook: string;
  actions: LifecycleAction[];
}

/** A problem the CLI reports for presets: its messages and how to fix them. */
export interface PresetProblemDetail {
  issues: string[];
  fix: string | null;
}

/**
 * Lifecycle actions of one linked preset (OpenSpec 2.4.0+), or the error that
 * kept them from being combined.
 */
export type PresetLifecycle =
  | { name: string; hooks: LifecycleHookActions[] }
  | { name: string; error: PresetProblemDetail };

/**
 * Lifecycle actions for a project (OpenSpec 2.3.0+). `configPath` and `line`
 * point at the `lifecycle:` key of the config file the CLI reads, or at the
 * `presets:` key for `preset-error` (a lookup that failed with `preset_*`
 * codes, such as a collection missing on this machine).
 */
export type LifecycleActionsResult =
  | { status: 'ok'; configPath: string; line: number; hooks: LifecycleHookActions[]; presets: PresetLifecycle[] }
  | { status: 'invalid'; configPath: string; line: number; issues: string[] }
  | ({ status: 'preset-error'; configPath: string; line: number } & PresetProblemDetail)
  | { status: 'unavailable' };

/**
 * The context new changes get (OpenSpec 2.4.0+), from `openspec instructions
 * create --json`: the default preset's context, then the project's.
 */
export type PresetContextResult =
  | { status: 'ok'; preset: string | null; context: string }
  | { status: 'unavailable' };

/**
 * Where a dedicated `store:` checkout resolves for a project (OpenSpec 2.4.0+),
 * as `openspec context --json` reports it. `bound` carries the bound checkout
 * and the binding file; `error` carries the CLI's first error code and message.
 */
export type StoreCheckoutResult =
  | { kind: 'bound'; storeId: string | null; path: string; binding: string }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'unavailable' };

/**
 * A pointer project's planning root, as `openspec context --json` resolves it
 * (a shared or bound dedicated Store checkout), with that root's parsed config.
 */
export type PlanningRootConfigResult =
  | { status: 'ok'; storeId: string | null; rootPath: string; planningContext: ParsedPlanningContext }
  | { status: 'error'; code: string; message: string }
  | { status: 'unavailable' };

export interface LegacyProjectDoc {
  path: string;
  content: string;
  description: string;
}

export type ProjectMigrationState = 'config-only' | 'legacy-present' | 'migration-needed';

export interface Spec {
  name: string;
  path: string;
  specContent: string;
  lastModified: string | null;
}

export interface Task {
  text: string;
  completed: boolean;
  line: number;
  subtasks: Task[];
}

export interface TaskProgress {
  done: number;
  total: number;
  percentage: number;
}

/** Progress of one project's active changes; archived changes never count. */
export interface ProjectProgress {
  /** False when the project's OpenSpec directory cannot be read. */
  available: boolean;
  activeChanges: number;
  /** Tasks summed across the active changes. */
  taskProgress: TaskProgress;
  /** Newest `lastModified` among the active changes, or null without any. */
  lastActivity: string | null;
}

/** Live progress summary of one registered project. */
export interface ProjectProgressSummary extends ProjectProgress {
  projectId: string;
}

export interface ProjectSummariesResponse {
  summaries: ProjectProgressSummary[];
}

export interface ChangeFile {
  name: string;              // Display name (filename without extension)
  path: string;              // Relative path from change root
  absolutePath: string;      // Full filesystem path
  type: 'markdown';
  folder: string;            // Folder name ("root" for top-level)
  content?: string;          // Markdown content
}

export interface OtherFile {
  name: string;              // Display name (filename with extension)
  path: string;              // Relative path from change root
  absolutePath: string;      // Full filesystem path
  type: 'markdown' | 'json' | 'yaml' | 'text';
  content: string;           // Raw text content
}

export interface FileGroup {
  name: string;              // Display name (e.g., "Core", "Mockups")
  folder: string;            // Folder path
  files: ChangeFile[];
  isCore: boolean;           // True for proposal/tasks/design group
}

export interface Change {
  name: string;
  path: string;
  isArchived: boolean;
  /** `created` in the change's `.openspec.yaml`, a local calendar day (`YYYY-MM-DD`). */
  createdDate: string | null;
  archivedDate: string | null;
  proposal: string | null;
  tasks: Task[];
  tasksRaw: string | null;
  taskProgress: TaskProgress;
  design: string | null;
  specDeltas: SpecDelta[];
  lastModified: string | null;
  // Generic files collection
  files: ChangeFile[];
  fileGroups: FileGroup[];
  otherFiles: OtherFile[];
  otherFileCount: number;
}

export interface SpecDelta {
  capability: string;
  content: string;
  operations: DeltaOperation[];
}

export interface DeltaOperation {
  type: 'added' | 'modified' | 'removed' | 'renamed';
  name: string;
  content: string;
  startLine: number;
  endLine: number;
}

export interface Stats {
  totalSpecs: number;
  activeChanges: number;
  archivedChanges: number;
  overallTaskProgress: TaskProgress;
}

export type SearchMatchSource = 'content' | 'name' | 'path';

export interface SearchMatchLocation {
  fileGroupName?: string;
  fileName?: string;
  specDeltaCapability?: string;
  otherFilePath?: string;
}

export interface SearchResult {
  type: 'spec' | 'change' | 'project';
  name: string;
  path: string;
  excerpt: string;
  matchLine: number;
  matchSource: SearchMatchSource;
  matchLocation?: SearchMatchLocation;
}

// Store Discovery Types

/**
 * A single OpenSpec v1.8 Store registered on this machine, as reported by
 * `openspec store list --json`. `root` is the normalized Store root path.
 */
export interface StoreRecord {
  id: string;
  root: string;
}

export type StoreDiscoveryStatus = 'stores' | 'empty' | 'unavailable';

/**
 * Structured diagnostic describing why Store discovery is unavailable.
 */
export interface StoreDiscoveryDiagnostic {
  code:
    | 'CLI_MISSING'
    | 'CLI_ERROR'
    | 'TIMEOUT'
    | 'MALFORMED_OUTPUT'
    | 'INVALID_SHAPE';
  message: string;
  exitCode?: number | null;
  stderr?: string;
}

/**
 * Tri-state result of read-only Store discovery.
 * - `stores`: one or more registered Stores parsed successfully.
 * - `empty`: the CLI reported no registered Stores.
 * - `unavailable`: the CLI is missing, failed, timed out, or returned
 *   malformed output; `reason` carries a structured diagnostic.
 */
export interface StoreDiscoveryResult {
  status: StoreDiscoveryStatus;
  stores: StoreRecord[];
  reason: StoreDiscoveryDiagnostic | null;
  checkedAt: string | null;
}

// API Response Types

export interface ProjectResponse {
  project: Project;
}

export interface SpecsResponse {
  specs: Spec[];
}

export interface SpecResponse {
  spec: Spec;
}

export interface ChangesResponse {
  active: Change[];
  archived: Change[];
}

export interface ChangeResponse {
  change: Change;
}

export interface StatsResponse {
  stats: Stats;
}

export interface SearchResponse {
  results: SearchResult[];
}

// Tool Compatibility Reference Types

export interface OpenSpecToolDeliveryDefinition {
  path: string;
  invocation: string | null;
}

export interface OpenSpecToolDefinition {
  id: string;
  name: string;
  commands: OpenSpecToolDeliveryDefinition | null;
  skills: OpenSpecToolDeliveryDefinition | null;
}

export interface OpenSpecToolDefinitionSource {
  version: string;
  url: string;
  verifiedAt: string;
}

export interface SharedSkillsSource {
  url: string;
  revision: string;
  updatedAt: string;
}

export interface SharedSkillsCompatibility {
  clientId: string;
  name: string;
  openSpecToolId?: string;
  note?: string;
}

// Deprecated aliases kept for backward imports — not used in new minimal schema
/** @deprecated use SharedSkillsCompatibility directly */
export type SharedSkillsAccessMode = string;
/** @deprecated */
export type SharedSkillsScope = string;
/** @deprecated */
export type SharedSkillsEvidenceKind = string;

/**
 * How a tool takes machine-wide (global) skills, from the `skills` package the
 * pinned OpenSpec release bundles: it reads the universal `~/.agents/skills`
 * folder, uses its own global folder (relative to home, optionally relocated by
 * an environment variable), or has no global folder and needs a project install.
 */
export type ToolScopeKind = 'universal' | 'linked' | 'project-only';

export interface ToolScopeSupport {
  kind: ToolScopeKind;
  /** Home-relative global skills folder; only for `linked`. */
  globalDir?: string;
  /** Environment variable that relocates the folder's base, and the path under it. */
  env?: { name: string; path: string };
}

export interface ToolScopeSupportData {
  source: { openspecTag: string; skillsVersion: string };
  tools: Record<string, ToolScopeSupport>;
}

export interface ToolCompatibilityReferenceResponse {
  officialDefinitions: OpenSpecToolDefinition[];
  officialSource: OpenSpecToolDefinitionSource;
  sharedSource: SharedSkillsSource;
  sharedCompatibility: SharedSkillsCompatibility[];
  /** OpenSpec tool id -> display name (official snapshot plus retired 1.x tools). */
  toolNames: Record<string, string>;
  /** Per-tool skill scope support for the pinned release. */
  scopeSupport: ToolScopeSupportData;
}

// Git state

export type GitChangeKind = 'added' | 'modified' | 'deleted' | 'renamed' | 'conflicted' | 'untracked';

export interface GitFileChange {
  /** Relative to the repository root. */
  path: string;
  kind: GitChangeKind;
}

export interface GitCommit {
  /** Abbreviated hash. */
  hash: string;
  subject: string;
  /** Commit date, ISO 8601. */
  date: string;
  /** The branch has an upstream that lacks this commit. */
  unpushed: boolean;
}

/** One worktree of the repository, as `git worktree list` reports it. */
export interface GitWorktree {
  /** Absolute path of the worktree. */
  path: string;
  /** Null while its HEAD is detached. */
  branch: string | null;
  /** Abbreviated hash of its HEAD; null before the first commit. */
  head: string | null;
  /** The worktree that holds the requested project. */
  current: boolean;
  locked: boolean;
  /** Git can prune it: its folder is gone. */
  prunable: boolean;
  /** Present only when the project declares a dedicated Store checkout (OpenSpec 2.4.0+). */
  storeCheckout?: WorktreeStoreCheckout;
}

/** A worktree's dedicated Store checkout binding, read from `openspec/.local/store-checkout.yaml`. */
export type WorktreeStoreCheckout =
  | { state: 'bound'; path: string }
  | { state: 'unbound' }
  | { state: 'invalid'; reason: 'unreadable' | 'other-store' | 'other-folder' | 'missing-checkout' };

export type GitStatusResponse =
  /** The project is not in a Git repository, or Git is not installed. */
  | { kind: 'none' }
  /** Git failed or did not answer in time. */
  | { kind: 'unavailable' }
  | {
      kind: 'repository';
      /** Absolute path of the repository root. */
      root: string;
      /** Null while HEAD is detached. */
      branch: string | null;
      /** Abbreviated hash of HEAD; null before the first commit. */
      head: string | null;
      upstream: string | null;
      /** Null without an upstream, as of the last fetch. */
      ahead: number | null;
      behind: number | null;
      commits: GitCommit[];
      /** Uncommitted files, cut to a limit; `fileCount` is the full count. */
      files: GitFileChange[];
      fileCount: number;
      /** The repository's worktrees; empty when Git could not list them. */
      worktrees: GitWorktree[];
    };

// WebSocket Event Types

export type WSEntity = 'project' | 'specs' | 'changes' | 'all';

/**
 * Cause metadata from a filesystem watcher event that triggered a refresh.
 */
export interface WSRefreshCause {
  type: 'add' | 'change' | 'unlink' | 'addDir' | 'unlinkDir';
  path?: string;
}

export interface WSDataRefreshMessage {
  type: 'data:refresh';
  entity: WSEntity;
  entityId?: string;
  data?: unknown;
  /** Set when the refresh was triggered by a watcher file change event. */
  cause?: WSRefreshCause;
}

export interface WSFileChangedMessage {
  type: 'file:changed';
  entity?: WSEntity;
  entityId?: string;
  data?: unknown;
}

export interface WSErrorMessage {
  type: 'error';
  message: string;
  data?: unknown;
}

export interface WSProjectBindMessage {
  type: 'project:bind';
  projectId: string | null;
}

export interface WSProjectBoundMessage {
  type: 'project:bound';
  activeProjectId: string | null;
  data?: unknown;
}

export interface WSConnectionInitMessage {
  type: 'connection:init';
  activeProjectId: string | null;
}

/** Every registered project's progress, broadcast to all clients when it changes. */
export interface WSProjectSummariesMessage {
  type: 'projects:summaries';
  summaries: ProjectProgressSummary[];
}

export type WSIncomingMessage = WSProjectBindMessage;

export type WSOutgoingMessage =
  | WSDataRefreshMessage
  | WSFileChangedMessage
  | WSErrorMessage
  | WSProjectBoundMessage
  | WSConnectionInitMessage
  | WSProjectSummariesMessage;

export type WSMessage =
  | WSIncomingMessage
  | WSOutgoingMessage;

// Parser result types

export interface ParseResult<T> {
  data: T | null;
  errors: string[];
  warnings: string[];
}

// Validation types

export type ValidationItemSeverity = 'ERROR' | 'WARNING' | 'INFO';
export type ValidationItemStatus = 'passed' | 'info' | 'warning' | 'failed';

export interface ValidationIssue {
  level: ValidationItemSeverity;
  path: string;
  message: string;
}

export type ValidationItemType = 'spec' | 'change' | 'project' | 'config' | 'unknown';

export interface ValidationItem {
  id: string;
  name: string;
  type: ValidationItemType;
  valid: boolean;
  status: ValidationItemStatus;
  issueCount: number;
  issues: ValidationIssue[];
  /** Config items only: the config file the validated root uses. */
  filePath?: string;
  /** Config items only: 1-based line of the top-level key the item reports on. */
  line?: number;
}

export interface ValidationSummary {
  totalItems: number;
  passed: number;
  failed: number;
  issueItems: number;
  statusCounts: Record<ValidationItemStatus, number>;
  severityCounts: Record<ValidationItemSeverity, number>;
}

export interface ValidationResult {
  status: 'passed' | 'failed';
  items: ValidationItem[];
  failedItems: ValidationItem[];
  issueItems: ValidationItem[];
  summary: ValidationSummary;
  runAt: string;
}

export interface ValidationErrorContext {
  command: string;
  exitCode: number | null;
  stderr: string;
}

export type DeltaOperationCounts = Partial<Record<DeltaOperation['type'], number>>;

/** A change whose spec deltas touch a capability, as listed in the spec's History. */
export interface SpecRelatedChange {
  /** Change directory name (archived changes keep their date prefix). */
  name: string;
  /** Name without the archive date prefix. */
  displayName: string;
  isArchived: boolean;
  archivedDate: string | null;
  lastModified: string | null;
  /** Non-zero requirement operation counts in the delta for the capability. */
  counts: DeltaOperationCounts;
}
