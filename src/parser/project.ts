import { readFile } from 'fs/promises';
import { join, basename, resolve, dirname } from 'path';
import { parseConfigYaml } from './config-yaml.js';
import type {
  InvalidPlanningContext,
  LegacyProjectDoc,
  PlanningContextRule,
  PlanningContextSection,
  PlanningContextSource,
  ParsedPlanningContext,
  PointerStoreCheckout,
  OperationGuidance,
  PresetLink,
  Project,
  ProjectMigrationState,
  ParseResult,
} from '../shared/types.js';

interface ParsedConfigFile {
  schema?: unknown;
  context?: unknown;
  rules?: unknown;
  store?: unknown;
  references?: unknown;
  presets?: unknown;
  operations?: unknown;
}

export interface PointerStoreDeclaration {
  /** Declared Store id; null only for an invalid map without a usable id. */
  id: string | null;
  checkout: PointerStoreCheckout;
}

const POINTER_STORE_MAP_KEYS = new Set(['id', 'checkout']);

function trimmedNonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Parse the optional `store:` pointer from config.yaml, in either form the
 * OpenSpec CLI accepts (2.4.0+): a plain Store id, or a map with a string `id`
 * and an optional `checkout` of `shared` or `dedicated`. A map the CLI would
 * reject (unknown key or checkout value, no id) is `invalid`, not dropped.
 * Other shapes degrade to null without invalidating the context.
 */
export function normalizePointerStore(value: unknown): PointerStoreDeclaration | null {
  if (typeof value === 'string') {
    const id = trimmedNonEmpty(value);
    return id ? { id, checkout: 'shared' } : null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const map = value as Record<string, unknown>;
  const id = trimmedNonEmpty(map.id);
  const hasUnknownKey = Object.keys(map).some((key) => !POINTER_STORE_MAP_KEYS.has(key));
  const checkout = map.checkout;

  if (!id || hasUnknownKey) {
    return { id, checkout: 'invalid' };
  }
  if (checkout === undefined || checkout === 'shared') {
    return { id, checkout: 'shared' };
  }
  if (checkout === 'dedicated') {
    return { id, checkout: 'dedicated' };
  }
  return { id, checkout: 'invalid' };
}

/**
 * Parse the optional `references:` list of Store ids from config.yaml.
 * Accepts both string entries and object entries with a string `id` (e.g.
 * `{ id, remote }`). Entries are trimmed, invalid entries ignored, and
 * duplicates removed by id preserving first occurrence. Invalid optional
 * shapes degrade to an empty array.
 */
export function normalizeReferenceStoreIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const ids: string[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    let rawId: unknown;
    if (typeof item === 'string') {
      rawId = item;
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      rawId = (item as Record<string, unknown>).id;
    } else {
      continue;
    }

    if (typeof rawId !== 'string') {
      continue;
    }

    const trimmed = rawId.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);
    ids.push(trimmed);
  }

  return ids;
}

function folderNameToProjectName(folderName: string): string {
  return folderName.replace(/[-_]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function humanizeArtifactId(value: string): string {
  return value
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getFirstNonEmptyLine(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0) ?? '';
}

function stringifyRuleValue(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => stringifyRuleValue(item))
      .filter((item) => item.length > 0)
      .join('\n');
  }

  return JSON.stringify(value, null, 2);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

/**
 * Read `presets:` leniently: the CLI is the strict judge and reports its own
 * errors through the lifecycle lookup, so entries that fit neither shape are
 * skipped here rather than making the config invalid.
 */
/**
 * `operations:` guidance, read like OpenSpec does: only `apply` and `archive`,
 * each a `guidance` list of strings. Blank lines and anything else are dropped.
 */
export function normalizeOperationGuidance(value: unknown): OperationGuidance[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const result: OperationGuidance[] = [];
  for (const operation of ['apply', 'archive'] as const) {
    const entry = (value as Record<string, unknown>)[operation];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const raw = (entry as { guidance?: unknown }).guidance;
    const guidance = Array.isArray(raw)
      ? raw.filter((line): line is string => typeof line === 'string').map((line) => line.trim()).filter(Boolean)
      : [];
    if (guidance.length > 0) result.push({ operation, guidance });
  }
  return result;
}

export function normalizePresetLinks(value: unknown): PresetLink[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const links: PresetLink[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }
    const entry = item as Record<string, unknown>;
    const use = Array.isArray(entry.use)
      ? entry.use.map(nonEmptyString).filter((name): name is string => name !== null)
      : [];
    const repo = nonEmptyString(entry.repo);
    const sha = nonEmptyString(entry.sha);
    const path = nonEmptyString(entry.path);
    if (repo && sha && !path) {
      links.push({ kind: 'repo', repo, sha, use });
    } else if (path && !repo) {
      links.push({ kind: 'path', path, use });
    }
  }
  return links;
}

function normalizeRules(value: unknown): PlanningContextSection[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [];
  }

  return Object.entries(value as Record<string, unknown>)
    .map(([artifactId, rawRules]) => {
      if (rawRules && typeof rawRules === 'object' && !Array.isArray(rawRules)) {
        const items = Object.entries(rawRules as Record<string, unknown>)
          .map(([label, itemValue]) => ({
            label,
            value: stringifyRuleValue(itemValue),
          }))
          .filter((item) => item.value.length > 0);

        if (items.length > 0) {
          return {
            artifactId,
            title: humanizeArtifactId(artifactId),
            content: items.map((item) => `${item.label}:\n${item.value}`).join('\n\n'),
            items,
          } satisfies PlanningContextSection;
        }
      }

      const content = stringifyRuleValue(rawRules);
      if (!content) {
        return null;
      }

      return {
        artifactId,
        title: humanizeArtifactId(artifactId),
        content,
        items: [{ label: 'rule', value: content }] satisfies PlanningContextRule[],
      } satisfies PlanningContextSection;
    })
    .filter((section): section is PlanningContextSection => section !== null);
}

function extractLegacyDescription(content: string): string {
  const descMatch = content.match(/^#\s+.+\n+(.+?)(?:\n\n|\n#|$)/s);
  return descMatch ? descMatch[1].trim() : '';
}

async function readOptionalLegacyProjectDoc(projectPath: string, warnings: string[]): Promise<LegacyProjectDoc | null> {
  try {
    const content = await readFile(projectPath, 'utf-8');
    return {
      path: projectPath,
      content,
      description: extractLegacyDescription(content),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      warnings.push('project.md not found');
      return null;
    }

    throw error;
  }
}

function determineMigrationState(aiContext: string, legacyProjectDoc: LegacyProjectDoc | null): ProjectMigrationState {
  if (!legacyProjectDoc) {
    return 'config-only';
  }

  return aiContext.length > 0 ? 'legacy-present' : 'migration-needed';
}

function buildCompatibilityContent(options: {
  configPath: string;
  schema: string;
  aiContext: string;
  artifactRules: PlanningContextSection[];
  legacyProjectDoc: LegacyProjectDoc | null;
}): string {
  const sections: string[] = [`# OpenSpec Planning Context`, '', `Source: ${options.configPath}`];

  sections.push('', '## AI Context', '', options.aiContext || '_No AI context configured._');

  sections.push('', '## Artifact Rules');
  if (options.artifactRules.length === 0) {
    sections.push('', '_No artifact-specific rules._');
  } else {
    for (const section of options.artifactRules) {
      sections.push('', `### ${section.title}`, '', section.content);
    }
  }

  sections.push('', '## Workflow Schema', '', options.schema || '_No schema configured._');

  if (options.legacyProjectDoc) {
    sections.push('', '## Legacy project.md (Deprecated)', '', options.legacyProjectDoc.content);
  }

  return `${sections.join('\n').trimEnd()}\n`;
}

function buildInvalidCompatibilityContent(options: {
  configPath: string;
  rawConfig: string;
  parseErrors: string[];
  legacyProjectDoc: LegacyProjectDoc | null;
}): string {
  const sections: string[] = [
    '# OpenSpec Planning Context',
    '',
    `Source: ${options.configPath}`,
    '',
    '## Config Status',
    '',
    'Invalid config.yaml',
    '',
    '## Parse Errors',
  ];

  if (options.parseErrors.length === 0) {
    sections.push('', '_No parse error details available._');
  } else {
    for (const error of options.parseErrors) {
      sections.push('', error);
    }
  }

  sections.push('', '## Raw config.yaml', '', '```yaml', options.rawConfig.trimEnd(), '```');

  if (options.legacyProjectDoc) {
    sections.push('', '## Legacy project.md (Deprecated)', '', options.legacyProjectDoc.content);
  }

  return `${sections.join('\n').trimEnd()}\n`;
}

function formatYamlIssues(issues: Array<{ message: string }>): string[] {
  return issues
    .map((issue) => issue.message.trim())
    .filter((message) => message.length > 0);
}

/**
 * Resolve the OpenSpec config file path, preferring `config.yaml` when both
 * `config.yaml` and `config.yml` exist. Returns null when neither exists.
 */
async function resolveConfigPath(openspecPath: string): Promise<string | null> {
  const yamlPath = join(openspecPath, 'config.yaml');
  const ymlPath = join(openspecPath, 'config.yml');

  try {
    await readFile(yamlPath, 'utf-8');
    return yamlPath;
  } catch {
    // fall through to .yml
  }

  try {
    await readFile(ymlPath, 'utf-8');
    return ymlPath;
  } catch {
    return null;
  }
}

export async function parseProject(openspecPath: string): Promise<ParseResult<Project>> {
  const errors: string[] = [];
  const warnings: string[] = [];

  const projectPath = join(openspecPath, 'project.md');
  const projectRoot = dirname(resolve(openspecPath));
  const folderName = basename(projectRoot);
  const name = folderNameToProjectName(folderName);

  try {
    const configPath = await resolveConfigPath(openspecPath);
    if (!configPath) {
      errors.push('config.yaml not found');
      return { data: null, errors, warnings };
    }

    const configContent = await readFile(configPath, 'utf-8');
    const legacyProjectDoc = await readOptionalLegacyProjectDoc(projectPath, warnings);
    const config = parseConfigYaml(configContent);
    warnings.push(...formatYamlIssues(config.warnings));

    if (config.status === 'invalid') {
      const parseErrors = formatYamlIssues(config.errors);
      errors.push(...parseErrors);

      const planningContext: InvalidPlanningContext = {
        source: {
          path: configPath,
          type: 'config' satisfies PlanningContextSource['type'],
        },
        status: 'invalid',
        rawConfig: configContent,
        parseErrors,
        firstErrorLine: config.firstErrorLine,
      };

      return {
        data: {
          name,
          description: '',
          path: configPath,
          content: buildInvalidCompatibilityContent({
            configPath,
            rawConfig: configContent,
            parseErrors,
            legacyProjectDoc,
          }),
          planningContext,
          legacyProjectDoc,
          migrationState: determineMigrationState('', legacyProjectDoc),
          pointerStoreId: null,
          pointerStoreCheckout: null,
          referenceStoreIds: [],
        },
        errors,
        warnings,
      };
    }

    const parsedConfig = (config.value ?? {}) as ParsedConfigFile;
    const pointerStore = normalizePointerStore(parsedConfig.store);
    const aiContext = normalizeText(parsedConfig.context);
    const schema = normalizeText(parsedConfig.schema);
    const artifactRules = normalizeRules(parsedConfig.rules);
    const migrationState = determineMigrationState(aiContext, legacyProjectDoc);
    const description = getFirstNonEmptyLine(aiContext);
    const content = buildCompatibilityContent({
      configPath,
      schema,
      aiContext,
      artifactRules,
      legacyProjectDoc,
    });
    const planningContext: ParsedPlanningContext = {
      source: {
        path: configPath,
        type: 'config' satisfies PlanningContextSource['type'],
      },
      status: 'parsed',
      aiContext,
      artifactRules,
      workflowSchema: schema,
      keyLines: config.keyLines,
      presetLinks: normalizePresetLinks(parsedConfig.presets),
      operationGuidance: normalizeOperationGuidance(parsedConfig.operations),
    };

    return {
      data: {
        name,
        description,
        path: configPath,
        content,
        planningContext,
        legacyProjectDoc,
        migrationState,
        pointerStoreId: pointerStore?.id ?? null,
        pointerStoreCheckout: pointerStore?.checkout ?? null,
        referenceStoreIds: normalizeReferenceStoreIds(parsedConfig.references),
      },
      errors,
      warnings,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      errors.push('config.yaml not found');
      return { data: null, errors, warnings };
    }

    errors.push(`Failed to read config.yaml: ${error}`);
    return { data: null, errors, warnings };
  }
}
