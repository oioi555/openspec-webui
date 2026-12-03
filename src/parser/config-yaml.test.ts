import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { parseConfigYaml, readConfigKeyLine, resolveRootConfigPath } from './config-yaml.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createRoot(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'config-yaml-'));
  tempDirs.push(root);
  await mkdir(join(root, 'openspec'), { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(root, 'openspec', name), content, 'utf-8');
  }
  return root;
}

const CONFIG = [
  'schema: spec-driven',
  '',
  'context: |',
  '  Project context.',
  '',
  'rules:',
  '  proposal:',
  '    - Keep it short.',
  'lifecycle:',
  '  actions: {}',
  '',
].join('\n');

test('readConfigKeyLine returns the 1-based line of a top-level key', async () => {
  const root = await createRoot({ 'config.yaml': CONFIG });
  const path = join(root, 'openspec', 'config.yaml');
  assert.equal(await readConfigKeyLine(path, 'schema'), 1);
  assert.equal(await readConfigKeyLine(path, 'context'), 3);
  assert.equal(await readConfigKeyLine(path, 'rules'), 6);
  assert.equal(await readConfigKeyLine(path, 'lifecycle'), 9);
});

test('readConfigKeyLine falls back to line 1 for a missing key or file', async () => {
  const root = await createRoot({ 'config.yaml': 'schema: spec-driven\n' });
  assert.equal(await readConfigKeyLine(join(root, 'openspec', 'config.yaml'), 'lifecycle'), 1);
  assert.equal(await readConfigKeyLine(join(root, 'openspec', 'missing.yaml'), 'schema'), 1);
});

test('resolveRootConfigPath prefers config.yaml and falls back to config.yml', async () => {
  const both = await createRoot({ 'config.yaml': CONFIG, 'config.yml': CONFIG });
  assert.equal(await resolveRootConfigPath(both), join(both, 'openspec', 'config.yaml'));

  const ymlOnly = await createRoot({ 'config.yml': 'schema: spec-driven\nlifecycle: {}\n' });
  const ymlPath = join(ymlOnly, 'openspec', 'config.yml');
  assert.equal(await resolveRootConfigPath(ymlOnly), ymlPath);
  assert.equal(await readConfigKeyLine(ymlPath, 'lifecycle'), 2);

  const none = await createRoot({});
  assert.equal(await resolveRootConfigPath(none), null);
});

test('parseConfigYaml records planning key lines', () => {
  const result = parseConfigYaml(CONFIG);
  assert.equal(result.status, 'parsed');
  assert.deepEqual(result.status === 'parsed' && result.keyLines, { schema: 1, context: 3, rules: 6, lifecycle: 9 });
});

test('parseConfigYaml ignores a duplicate key inside lifecycle', () => {
  const result = parseConfigYaml([
    'schema: spec-driven',
    'context: Keep going.',
    'lifecycle:',
    '  actions:',
    '    notify:',
    '      title: One',
    '      title: Two',
    '      instructions: Tell the team.',
    '',
  ].join('\n'));
  assert.equal(result.status, 'parsed');
  if (result.status === 'parsed') {
    assert.deepEqual(result.value, { schema: 'spec-driven', context: 'Keep going.' });
    assert.equal(result.keyLines.lifecycle, 3);
  }
});

test('parseConfigYaml ignores a repeated lifecycle key', () => {
  const result = parseConfigYaml('schema: spec-driven\nlifecycle: {}\nlifecycle: {}\n');
  assert.equal(result.status, 'parsed');
  assert.equal(result.status === 'parsed' && result.keyLines.lifecycle, 2);
});

test('parseConfigYaml keeps duplicates outside lifecycle invalid', () => {
  const result = parseConfigYaml('schema: a\nschema: b\nlifecycle:\n  actions:\n    x:\n      title: 1\n      title: 2\n');
  assert.equal(result.status, 'invalid');
  assert.equal(result.status === 'invalid' && result.firstErrorLine !== null, true);

  const withoutLifecycle = parseConfigYaml('schema: a\nschema: b\n');
  assert.equal(withoutLifecycle.status, 'invalid');
  assert.equal(withoutLifecycle.status === 'invalid' && withoutLifecycle.firstErrorLine, 2);
});

test('parseConfigYaml reports the first syntax error line', () => {
  const result = parseConfigYaml('schema: spec-driven\ncontext: |\n  ok\nrules:\n  proposal: [\n');
  assert.equal(result.status, 'invalid');
  assert.equal(typeof (result.status === 'invalid' && result.firstErrorLine), 'number');
});
