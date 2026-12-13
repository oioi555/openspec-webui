import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { shouldAttachProjectHeader } from './api';

// Callers that send `X-Project-Id` themselves, for a project they name.
const SENDS_OWN_HEADER = new Set(['/git-status']);

/**
 * The server routes that answer for a project: their handler resolves the
 * project, which falls back to the global default without the header.
 */
async function projectScopedRoutes(): Promise<string[]> {
  const source = await readFile(new URL('../../../src/server/routes/api.ts', import.meta.url), 'utf8');
  const starts = [...source.matchAll(/fastify\.(?:get|post|put|patch|delete)(?:<[^>]*>)?\(\s*'(\/api\/[^']*)'/g)];
  return starts.flatMap((match, index) => {
    const end = starts[index + 1]?.index ?? source.length;
    const handler = source.slice(match.index, end);
    return /resolveProjectContext\(request|readProjectIdHeader\(request\)/.test(handler) ? [match[1]] : [];
  });
}

test('every project-scoped request carries the window\'s project', async () => {
  const routes = await projectScopedRoutes();
  // The guard must actually see the routes it protects.
  assert.ok(routes.includes('/api/specs') && routes.includes('/api/store-checkout') && routes.includes('/api/path-status'), routes.join(', '));

  for (const route of routes) {
    const path = route.slice('/api'.length).replace(/:[A-Za-z]+/g, 'sample');
    if (SENDS_OWN_HEADER.has(path)) continue;
    assert.ok(shouldAttachProjectHeader(path), `${route} is project-scoped, so the client must send X-Project-Id`);
  }
});
