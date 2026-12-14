import { readFile } from 'fs/promises';
import { join } from 'path';
import { isMap, isScalar, isSeq, LineCounter, parseDocument, type Document, type Pair, type YAMLError, type YAMLWarning } from 'yaml';

/** Top-level config keys whose line the Dashboard links to. */
export const PLANNING_CONFIG_KEYS = ['context', 'rules', 'operations', 'schema', 'lifecycle', 'presets'] as const;
export type PlanningConfigKey = (typeof PLANNING_CONFIG_KEYS)[number];

export type ConfigKeyLines = Partial<Record<PlanningConfigKey, number>>;

export type ParsedConfigYaml =
  | { status: 'parsed'; value: unknown; keyLines: ConfigKeyLines; warnings: YAMLWarning[] }
  | { status: 'invalid'; errors: YAMLError[]; firstErrorLine: number | null; warnings: YAMLWarning[] };

function topLevelPairs(doc: Document): Pair[] {
  return isMap(doc.contents) ? (doc.contents.items as Pair[]) : [];
}

function pairKey(pair: Pair): unknown {
  return isScalar(pair.key) ? pair.key.value : undefined;
}

function hasDuplicateMapKey(node: unknown): boolean {
  if (isMap(node)) {
    const seen = new Set<string>();
    for (const pair of node.items as Pair[]) {
      const key = isScalar(pair.key) ? `${typeof pair.key.value}:${String(pair.key.value)}` : String(pair.key);
      if (seen.has(key) || hasDuplicateMapKey(pair.value)) {
        return true;
      }
      seen.add(key);
    }
    return false;
  }
  if (isSeq(node)) {
    return node.items.some((item) => hasDuplicateMapKey(item));
  }
  return false;
}

function errorLine(error: YAMLError | undefined): number | null {
  return error?.linePos?.[0]?.line ?? null;
}

/**
 * Parse `openspec/config.yaml` the way the OpenSpec CLI (2.3.0+) does: the
 * top-level `lifecycle:` block has its own strict reader, so problems confined
 * to it (duplicate keys inside it, a repeated `lifecycle:` key) never make the
 * rest of the config invalid. Any other error still does.
 */
export function parseConfigYaml(content: string): ParsedConfigYaml {
  const lineCounter = new LineCounter();
  const doc = parseDocument(content, { lineCounter });

  const syntaxError = doc.errors.find((error) => error.code !== 'DUPLICATE_KEY');
  if (syntaxError) {
    return { status: 'invalid', errors: doc.errors, firstErrorLine: errorLine(doc.errors[0]), warnings: doc.warnings };
  }

  const keyLines: ConfigKeyLines = {};
  for (const pair of topLevelPairs(doc)) {
    const key = pairKey(pair);
    if (typeof key === 'string' && (PLANNING_CONFIG_KEYS as readonly string[]).includes(key) && !(key in keyLines)) {
      const offset = isScalar(pair.key) ? pair.key.range?.[0] : undefined;
      if (offset !== undefined) {
        keyLines[key as PlanningConfigKey] = lineCounter.linePos(offset).line;
      }
    }
  }

  const lifecyclePairs = topLevelPairs(doc).filter((pair) => pairKey(pair) === 'lifecycle');
  if (isMap(doc.contents) && lifecyclePairs.length > 0) {
    doc.contents.items = doc.contents.items.filter((pair) => !lifecyclePairs.includes(pair as Pair));
  }
  if (doc.errors.length > 0 && (lifecyclePairs.length === 0 || hasDuplicateMapKey(doc.contents))) {
    return { status: 'invalid', errors: doc.errors, firstErrorLine: errorLine(doc.errors[0]), warnings: doc.warnings };
  }

  return { status: 'parsed', value: doc.toJS(), keyLines, warnings: doc.warnings };
}

/**
 * Resolve a root's OpenSpec config file, preferring `config.yaml` over
 * `config.yml`. Returns null when neither can be read.
 */
export async function resolveRootConfigPath(root: string): Promise<string | null> {
  for (const name of ['config.yaml', 'config.yml']) {
    const path = join(root, 'openspec', name);
    try {
      await readFile(path, 'utf-8');
      return path;
    } catch {
      // try the next name
    }
  }
  return null;
}

/** 1-based line of a top-level key in a config file; 1 when the key or file cannot be found. */
export async function readConfigKeyLine(configPath: string, key: string): Promise<number> {
  let content: string;
  try {
    content = await readFile(configPath, 'utf-8');
  } catch {
    return 1;
  }
  const lineCounter = new LineCounter();
  const doc = parseDocument(content, { lineCounter });
  const pair = topLevelPairs(doc).find((candidate) => pairKey(candidate) === key);
  const offset = pair && isScalar(pair.key) ? pair.key.range?.[0] : undefined;
  return offset === undefined ? 1 : lineCounter.linePos(offset).line;
}
