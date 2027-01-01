import assert from 'node:assert/strict';
import test from 'node:test';

import * as api from '../lib/api';
import { searchOpenSpec, type SearchableData } from '../../../src/parser/search.ts';
import { answerRequest } from './answers';

const searchData: SearchableData = {
  project: { name: 'demo', path: '/home/you/projects/demo', content: 'context' },
  specs: [{ name: 'timeline-view', path: '/home/you/projects/demo/openspec/specs/timeline-view', specContent: 'Shows the history' }],
  changes: {
    active: [
      {
        name: 'demo-add-bookmarks',
        path: '/home/you/projects/demo/openspec/changes/demo-add-bookmarks',
        isArchived: false,
        fileGroups: [{ name: 'proposal', files: [{ name: 'proposal', path: 'proposal.md', content: 'Nothing about the timeline' }] }],
        otherFiles: [],
        specDeltas: [],
      },
    ],
    archived: [],
  },
};

const RECORDED: Record<string, unknown> = {
  search: searchData,
  validate: { status: 'passed', items: [], runAt: '2027-01-01T00:00:00.000Z' },
};

/** Recorded files by name; every name is answered, so that only a missing rule fails. */
function recordings() {
  const names: string[] = [];
  return {
    names,
    fetchRecording: async (name: string) => {
      names.push(name);
      return Response.json(RECORDED[name] ?? {});
    },
  };
}

async function ask(path: string, init: RequestInit = {}) {
  const { names, fetchRecording } = recordings();
  const response = await answerRequest(path, init, fetchRecording);
  return { names, response, body: response ? await response.json() : null };
}

test('every request of the app has an answer in the demo', async (t) => {
  const asked: string[] = [];
  let failure: unknown = null;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^\/api/, '');
    asked.push(`${init.method ?? 'GET'} ${path}`);
    try {
      return (await answerRequest(path, init, recordings().fetchRecording)) ?? Response.json({ error: 'not available' }, { status: 501 });
    } catch (error) {
      failure = error;
      throw error;
    }
  });

  for (const [name, value] of Object.entries(api)) {
    if (typeof value !== 'function' || name === 'ApiError') continue;
    const before = asked.length;
    // The result does not matter: the recorded body is empty here.
    await Promise.resolve()
      .then(() => (value as (...args: unknown[]) => unknown)('x'))
      .catch(() => {});
    assert.equal(failure, null, `${name}: ${String(failure)}`);
    if (/^(get|refresh|add|remove|activate|run|browse|search)/.test(name) && !['getActiveProjectContext', 'getApiErrorMessage'].includes(name)) {
      assert.ok(asked.length > before, `${name} sent no request`);
    }
  }
  api.setActiveProjectContext(null);
  assert.ok(asked.length >= 20, `only ${asked.length} requests were checked`);
});

test('an unknown request fails instead of pretending to work', async () => {
  await assert.rejects(ask('/something-new'), /no answer for GET \/something-new/);
  await assert.rejects(ask('/specs', { method: 'POST' }), /no answer for POST \/specs/);
});

test('lists and documents come from their recorded files', async () => {
  assert.deepEqual((await ask('/commands/availability')).names, ['commands/availability']);
  assert.deepEqual((await ask('/specs/timeline-view')).names, ['specs/timeline-view']);
  assert.deepEqual((await ask(`/specs/${encodeURIComponent('identity/user-auth')}`)).names, ['specs/identity/user-auth']);
  assert.deepEqual((await ask('/changes/2027-01-02-add-timeline-view')).names, ['changes/2027-01-02-add-timeline-view']);
});

test('the search finds what the server finds', async () => {
  const { names, body } = await ask('/search?q=timeline');
  assert.deepEqual(names, ['search']);
  assert.deepEqual(body, JSON.parse(JSON.stringify({ results: searchOpenSpec(searchData, 'timeline') })));
  assert.deepEqual(body.results.map((result: { name: string }) => result.name), ['timeline-view', 'demo-add-bookmarks']);
});

test('a short search is empty and loads nothing', async () => {
  assert.deepEqual(await ask('/search?q=t').then(({ names, body }) => ({ names, body })), { names: [], body: { results: [] } });
});

test('validation shows the recorded result with the time of this run', async () => {
  const { body } = await ask('/validate', { method: 'POST' });
  assert.equal(body.status, 'passed');
  assert.ok(Date.now() - Date.parse(body.runAt) < 60_000);
});

test('actions that need the server are not available', async () => {
  for (const [path, method] of [
    ['/projects', 'POST'],
    ['/projects/demo', 'DELETE'],
    ['/projects/demo/activate', 'POST'],
    ['/fs/browse', 'GET'],
    ['/fs/browse?path=%2Fhome', 'GET'],
  ]) {
    assert.deepEqual(await ask(path, { method }), { names: [], response: null, body: null }, `${method} ${path}`);
  }
});
