import type { InvocationFormId } from './commandTypes';

export type {
  DeltaOperationCounts,
  GitChangeKind,
  GitCommit,
  GitFileChange,
  GitStatusResponse,
  GitWorktree,
  WorktreeStoreCheckout,
  ProjectProgress,
  ProjectProgressSummary,
  ProjectSummariesResponse,
  SpecRelatedChange,
  OpenSpecToolDefinition,
  OpenSpecToolDefinitionSource,
  OpenSpecToolDeliveryDefinition,
  SharedSkillsCompatibility,
  SharedSkillsSource,
  ToolCompatibilityReferenceResponse,
  ToolScopeKind,
  ToolScopeSupport,
  ToolScopeSupportData,
} from '../../../../src/shared/types.ts';

export type ApiErrorCode =
  | 'ACTIVATION_FAILED'
  | 'INVALID_PROJECT_PATH'
  | 'NO_ACTIVE_PROJECT'
  | 'PROJECT_NOT_FOUND';

export interface StructuredApiError {
  code?: ApiErrorCode | string;
  error?: string;
  metadata?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | string | null;
  readonly metadata?: Record<string, unknown>;
  readonly body?: unknown;

  constructor(options: {
    status: number;
    message: string;
    code?: ApiErrorCode | string | null;
    metadata?: Record<string, unknown>;
    body?: unknown;
  }) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code ?? null;
    this.metadata = options.metadata;
    this.body = options.body;
  }
}

export interface Project {
  name: string;
  description: string;
  path: string;
  content: string;
  planningContext:
    | {
        source: {
          path: string;
          type: 'config';
        };
        status: 'parsed';
        aiContext: string;
        artifactRules: Array<{
          artifactId: string;
          title: string;
          content: string;
          items: Array<{
            label: string;
            value: string;
          }>;
        }>;
        workflowSchema: string;
        /** 1-based lines of the top-level config keys that are present. */
        keyLines?: Partial<Record<'context' | 'rules' | 'operations' | 'schema' | 'lifecycle' | 'presets', number>>;
        /** Preset collections linked under `presets:` (OpenSpec 2.4.0+). */
        presetLinks?: PresetLink[];
        /** `operations:` guidance for `apply` and `archive`. */
        operationGuidance?: OperationGuidance[];
      }
    | {
        source: {
          path: string;
          type: 'config';
        };
        status: 'invalid';
        rawConfig: string;
        parseErrors: string[];
        /** 1-based line of the first parse error, when known. */
        firstErrorLine?: number | null;
      };
  legacyProjectDoc: {
    path: string;
    content: string;
    description: string;
  } | null;
  migrationState: 'config-only' | 'legacy-present' | 'migration-needed';
  pointerStoreId: string | null;
  /** `store:` checkout mode (OpenSpec 2.4.0+ map form); null when no `store:` is declared */
  pointerStoreCheckout: PointerStoreCheckout | null;
  referenceStoreIds: string[];
}

export interface ProjectEntry {
  id: string;
  path: string;
  label: string;
  addedAt: number;
  lastOpenedAt: number;
  pointerStoreId: string | null;
  /** `store:` checkout mode (OpenSpec 2.4.0+ map form); null when no `store:` is declared */
  pointerStoreCheckout: PointerStoreCheckout | null;
  referenceStoreIds: string[];
}

export type PointerStoreCheckout = 'shared' | 'dedicated' | 'invalid';

// Store Discovery Types (mirrors src/shared/types.ts)

export interface StoreRecord {
  id: string;
  root: string;
}

export type StoreDiscoveryStatus = 'stores' | 'empty' | 'unavailable';

export interface StoreDiscoveryDiagnostic {
  code: 'CLI_MISSING' | 'CLI_ERROR' | 'TIMEOUT' | 'MALFORMED_OUTPUT' | 'INVALID_SHAPE';
  message: string;
  exitCode?: number | null;
  stderr?: string;
}

export interface StoreDiscoveryResult {
  status: StoreDiscoveryStatus;
  stores: StoreRecord[];
  reason: StoreDiscoveryDiagnostic | null;
  checkedAt: string | null;
}

export interface ProjectListResponse {
  projects: ProjectEntry[];
  activeProjectId: string | null;
}

export interface ProjectSelectionResponse {
  project: ProjectEntry;
  activeProjectId: string | null;
}

export interface RemoveProjectResponse {
  removedProjectId: string;
  activeProjectId: string | null;
}

export interface Spec {
  name: string;
  path: string;
  specContent: string;
  lastModified: string | null;
  /** Changes whose spec deltas touch this capability (History). */
  relatedChanges?: import('../../../../src/shared/types.ts').SpecRelatedChange[];
}

export interface SpecSummary {
  name: string;
  path: string;
  lastModified: string | null;
}

export interface TaskProgress {
  done: number;
  total: number;
  percentage: number;
}

export interface ChangeFile {
  name: string;
  path: string;
  absolutePath: string;
  type: 'markdown';
  folder: string;
  content?: string;
}

export interface OtherFile {
  name: string;
  path: string;
  absolutePath: string;
  type: 'markdown' | 'json' | 'yaml' | 'text';
  content: string;
}

export interface FileGroup {
  name: string;
  folder: string;
  files: ChangeFile[];
  isCore: boolean;
}

export interface ChangeSummary {
  name: string;
  path: string;
  isArchived: boolean;
  createdDate: string | null;
  archivedDate: string | null;
  lastModified: string | null;
  taskProgress: TaskProgress;
  specDeltaCount: number;
  /** Capability paths the change has a spec delta for. */
  specNames: string[];
  hasProposal: boolean;
  hasDesign: boolean;
  fileCount: number;
  groupCount: number;
  otherFileCount: number;
}

export interface Task {
  text: string;
  completed: boolean;
  line: number;
  subtasks: Task[];
}

export interface SpecDelta {
  capability: string;
  content: string;
  operations: {
    type: 'added' | 'modified' | 'removed' | 'renamed';
    name: string;
    content: string;
    startLine: number;
    endLine: number;
  }[];
}

export interface Change {
  name: string;
  path: string;
  isArchived: boolean;
  createdDate: string | null;
  archivedDate: string | null;
  lastModified: string | null;
  proposal: string | null;
  tasks: Task[];
  tasksRaw: string | null;
  taskProgress: TaskProgress;
  design: string | null;
  specDeltas: SpecDelta[];
  files: ChangeFile[];
  fileGroups: FileGroup[];
  otherFiles: OtherFile[];
  otherFileCount: number;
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

export type CommandDelivery = 'commands' | 'skills' | 'both' | null;
export type SharedSkillTarget = 'agents' | 'antigravity' | 'codex' | 'zed' | 'amp' | 'gsd' | 'multi' | 'legacy';

/** Where an integration's evidence was found: the repository or the user's home (global install). */
export type IntegrationScope = 'project' | 'global';

/** One detected OpenSpec command artifact: the workflow id and its repo-relative source path. */
export interface CommandInventoryItem {
  workflowId: string;
  /** Posix-normalized path relative to the project root. */
  source: string;
}

/**
 * The complete Commands inventory for one detected tool. `form` is the
 * invocation form those command files produce. Authoritative, workflow-specific
 * evidence — unlike the legacy singular `form`/`source` fields.
 */
export interface CommandInventory {
  form: InvocationFormId;
  items: CommandInventoryItem[];
}

/** One detected OpenSpec skill artifact: the canonical skill name and its SKILL.md source path. */
export interface SkillInventoryItem {
  skillName: string;
  /** Posix-normalized path relative to the project root. */
  source: string;
}

/**
 * The complete Skills inventory for one detected tool. `form` is the primary
 * invocation form; `alternateForms` carries additional documented invocation
 * forms for legacy-ambiguous and Codex-led shared `.agents` trees.
 */
export interface SkillInventory {
  form: InvocationFormId;
  alternateForms?: InvocationFormId[];
  items: SkillInventoryItem[];
}

/**
 * A detected repo-local OpenSpec integration. `commands` and `skills` are the
 * authoritative per-workflow inventories. The remaining fields (`delivery`,
 * `form`, `example`, `source`) are legacy aggregate presentation data that MUST
 * NOT be used for candidate eligibility because they discard dual-delivery and
 * per-workflow evidence.
 */
export interface DetectedIntegration {
  tool: string;
  /** @deprecated Legacy aggregate presentation data. */
  delivery: 'commands' | 'skills' | 'both';
  /** @deprecated Legacy representative form. */
  form: InvocationFormId;
  /** @deprecated Legacy example invocation for the representative form. */
  example: string;
  /** @deprecated Legacy representative source path. */
  source: string;
  /** Authoritative Commands evidence, or null when no command artifact matched. */
  commands: CommandInventory | null;
  /** Authoritative Skills evidence, or null when no skill artifact matched. */
  skills: SkillInventory | null;
  /** Resolved target for the shared `.agents/skills` tree. */
  sharedSkillTarget?: SharedSkillTarget;
  /** Evidence scope; normalized to `'project'` when missing or unknown. */
  scope: IntegrationScope;
  /**
   * OpenSpec tool ids (e.g. `codex`, `cursor`, `kimi`) listed in a 2.x
   * multi-line `.agents/skills/.openspec-target` marker that read the shared
   * `.agents/skills` tree. Absent when no such list exists.
   */
  sharedSkillTargets?: string[];
}

export interface ToolInvocationOption {
  tool: string;
  form: InvocationFormId;
}

export interface CommandAvailability {
  status: 'ready' | 'unavailable';
  profile: string | null;
  workflows: string[];
  /** @deprecated Retired in OpenSpec 2.x; `null` for 2.x CLIs and never rendered. */
  delivery: CommandDelivery;
  /** `project` when `openspec/config.yaml` records `skillsScope: project`, else null. */
  skillsScope: 'project' | null;
  /** Whether OpenSpec-managed GitHub Copilot cloud coding-agent files exist in the repository. */
  copilotCloud: boolean;
  /** Detected OpenSpec tool integrations for the active repository (hints only). */
  integrations: DetectedIntegration[];
  /** Deduplicated distinct invocation-form candidates from detection. */
  forms: InvocationFormId[];
  /**
   * Static catalog of supported tool-to-form options for the copy-time
   * selector. Always present — even when the server detects nothing or the CLI
   * config is unavailable — so the UI can offer official tool choices with
   * zero detections.
   */
  toolOptions: ToolInvocationOption[];
  error: string | null;
}

export type VersionToolStatus = 'up-to-date' | 'update-available' | 'unavailable' | 'unknown';

export interface ToolVersionStatus {
  currentVersion: string | null;
  latestVersion: string | null;
  updateAvailable: boolean;
  status: VersionToolStatus;
  error: string | null;
  notInstalled: boolean;
  /** Install manager from `openspec version --json` (e.g. `npm`, `homebrew`); null for older CLIs. */
  installManager?: string | null;
  /** Install scope from `openspec version --json` (e.g. `global`); null for older CLIs. */
  installScope?: string | null;
  /** CLI-suggested update command from `openspec version --check --json`, else null. */
  updateCommand?: string | null;
}

export interface VersionStatusResponse {
  loading: boolean;
  checkedAt: string | null;
  tools: {
    webui: ToolVersionStatus;
    openspec: ToolVersionStatus;
  };
}

export type ProjectVersionUpdateStatus = 'up-to-date' | 'update-available' | 'legacy-cleanup' | 'unknown';

/** Machine-wide (`~/.agents/skills`) skill status, derived from the 2.x dry run. */
export type MachineSkillsStatus = 'up-to-date' | 'update-available' | 'unknown';

export interface ProjectVersionStatusEntry {
  /** Registered project root path. */
  path: string;
  /** OpenSpec CLI version detected from the project's generated skill files, or null when unknown. */
  generationVersion: string | null;
  /** Current global OpenSpec CLI version used as the comparison baseline for this entry. */
  currentVersion: string | null;
  /** Derived update status for the project. */
  status: ProjectVersionUpdateStatus;
  /** 2.x only: number of project files `openspec update` would change. */
  changedFiles?: number;
  /** Which OpenSpec skills the project uses; absent when none were detected. */
  skillsScope?: 'project' | 'shared';
}

export interface ProjectVersionStatusResponse {
  /** Current global OpenSpec CLI version (comparison baseline for every entry). */
  currentCliVersion: string | null;
  checkedAt: string | null;
  projects: ProjectVersionStatusEntry[];
  machineSkills: MachineSkills;
}

/**
 * The machine's skills. From OpenSpec 2.4.1, the files `openspec update`
 * would replace or delete that the CLI marks as edited, or cannot check.
 */
export interface MachineSkills {
  status: MachineSkillsStatus;
  editedFiles: string[];
  unverifiedFiles: string[];
}

export interface BrowseDirEntry {
  name: string;
  path: string;
  hasOpenSpec: boolean;
}

export interface BrowseResult {
  path: string;
  parent: string | null;
  dirs: BrowseDirEntry[];
  error?: string;
}

export type ValidationItemSeverity = 'ERROR' | 'WARNING' | 'INFO';
export type ValidationItemStatus = 'passed' | 'info' | 'warning' | 'failed';

export interface ValidationIssue {
  level: ValidationItemSeverity;
  path: string;
  message: string;
}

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

/** Where a dedicated `store:` checkout resolves (mirrors src/shared/types.ts). */
export type StoreCheckoutResult =
  | { kind: 'bound'; storeId: string | null; path: string; binding: string }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'unavailable' };

/** The context new changes get, with the default preset's merged in (mirrors src/shared/types.ts). */
export type PresetContextResult =
  | { status: 'ok'; preset: string | null; context: string }
  | { status: 'unavailable' };

/** Guidance for how agents carry out one operation (mirrors src/shared/types.ts). */
export interface OperationGuidance {
  operation: 'apply' | 'archive';
  guidance: string[];
}

/** A pointer project's planning root and its parsed config (mirrors src/shared/types.ts). */
export type PlanningRootConfigResult =
  | {
      status: 'ok';
      storeId: string | null;
      rootPath: string;
      planningContext: Extract<Project['planningContext'], { status: 'parsed' }>;
    }
  | { status: 'error'; code: string; message: string }
  | { status: 'unavailable' };

/** One `presets:` entry (mirrors src/shared/types.ts). */
export type PresetLink =
  | { kind: 'repo'; repo: string; sha: string; use: string[] }
  | { kind: 'path'; path: string; use: string[] };

export interface PresetProblemDetail {
  issues: string[];
  fix: string | null;
}

/** Lifecycle actions of one linked preset (OpenSpec 2.4.0+), or why they could not be combined. */
export type PresetLifecycle =
  | { name: string; hooks: LifecycleHookActions[] }
  | { name: string; error: PresetProblemDetail };

/**
 * Lifecycle actions for the project (OpenSpec 2.3.0+); `line` is the
 * `lifecycle:` key's line, or the `presets:` key's line for `preset-error`.
 */
export type LifecycleActionsResult =
  | { status: 'ok'; configPath: string; line: number; hooks: LifecycleHookActions[]; presets?: PresetLifecycle[] }
  | { status: 'invalid'; configPath: string; line: number; issues: string[] }
  | ({ status: 'preset-error'; configPath: string; line: number } & PresetProblemDetail)
  | { status: 'unavailable' };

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
