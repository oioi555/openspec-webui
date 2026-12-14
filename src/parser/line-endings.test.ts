import assert from 'node:assert/strict';
import { cp, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { parseOpenSpec } from './index.js';

const sandbox = await mkdtemp(join(tmpdir(), 'openspec-webui-line-endings-'));
after(() => rm(sandbox, { recursive: true, force: true }));

const CONFIG = [
  'schema: spec-driven',
  'context: |',
  '  Line one.',
  '  Line two.',
  'rules:',
  '  proposal:',
  '    - State scope.',
  'operations:',
  '  apply:',
  '    guidance:',
  '      - Lint first.',
  '',
].join('\n');

async function toCrlf(dir: string): Promise<void> {
  for (const entry of await readdir(dir)) {
    const path = join(dir, entry);
    if ((await stat(path)).isDirectory()) {
      await toCrlf(path);
    } else if (/\.(md|ya?ml)$/.test(entry)) {
      await writeFile(path, (await readFile(path, 'utf8')).replace(/\r?\n/g, '\r\n'));
    }
  }
}

async function fixture(name: string): Promise<string> {
  const openspec = join(sandbox, name, 'openspec');
  await cp(join(process.cwd(), 'test-openspec'), openspec, { recursive: true });
  await writeFile(join(openspec, 'config.yaml'), CONFIG);
  return openspec;
}

/** Drop what legitimately differs (paths, times) and the line endings of whole documents. */
function comparable(value: unknown, root: string): unknown {
  return JSON.parse(JSON.stringify(value, (key, item) => {
    if (key === 'lastModified' || key === 'name' && typeof item === 'string' && /^(Lf|Crlf)$/.test(item)) return undefined;
    if (typeof item === 'string') return item.replaceAll(root, 'ROOT').replace(/\r\n/g, '\n');
    return item;
  }));
}

test('a project written with CRLF line endings parses like the same project with LF', async () => {
  const lf = await fixture('lf');
  const crlf = await fixture('crlf');
  await toCrlf(crlf);
  assert.match(await readFile(join(crlf, 'config.yaml'), 'utf8'), /\r\n/);

  const fromLf = await parseOpenSpec(lf);
  const fromCrlf = await parseOpenSpec(crlf);
  assert.deepEqual(fromCrlf.errors, fromLf.errors);
  assert.deepEqual(comparable(fromCrlf.data, join(sandbox, 'crlf')), comparable(fromLf.data, join(sandbox, 'lf')));
});

test('only whole documents keep their CRLF; parsed fields never carry a carriage return', async () => {
  const crlf = await fixture('crlf-fields');
  await toCrlf(crlf);
  const { data } = await parseOpenSpec(crlf);
  // Bodies handed to the Markdown renderer as they are on disk.
  const wholeDocuments = new Set(['specContent', 'proposal', 'design', 'tasksRaw', 'content']);
  const leaks: string[] = [];
  const walk = (value: unknown, path: string, key: string) => {
    if (typeof value === 'string') {
      if (value.includes('\r') && !wholeDocuments.has(key)) leaks.push(path);
      return;
    }
    if (value && typeof value === 'object') {
      for (const [childKey, child] of Object.entries(value)) walk(child, `${path}.${childKey}`, childKey);
    }
  };
  walk(data, 'data', '');
  assert.deepEqual(leaks, []);
});
