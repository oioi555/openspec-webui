import assert from 'node:assert/strict';
import test from 'node:test';

import { findDemoParts, findLeftovers, neutralize, toSearchData } from './demo-data.mjs';

test('paths are replaced in every string, including keys', () => {
  const answer = {
    path: '/tmp/demo-x/home/projects/app',
    list: ['see /tmp/demo-x/home/projects/app/a.md and /tmp/demo-x/home', 7, null],
    '/tmp/demo-x/home': true,
  };
  assert.deepEqual(neutralize(answer, [['/tmp/demo-x/home', '/home/you']]), {
    path: '/home/you/projects/app',
    list: ['see /home/you/projects/app/a.md and /home/you', 7, null],
    '/home/you': true,
  });
});

test('a longer name that starts the same is left alone', () => {
  assert.equal(neutralize('/home/alice/x /home/al/x', [['/home/al', '/home/you']]), '/home/alice/x /home/you/x');
});

test('the home folder, the temporary folder, and the user name are found', () => {
  const machine = { paths: ['/tmp/demo-x', '/srv/people/alice'], user: 'alice' };
  assert.deepEqual(findLeftovers('{"path":"/home/you/app"}', machine), []);
  assert.deepEqual(findLeftovers('{"path":"/tmp/demo-x/home"}', machine), ['/tmp/demo-x']);
  assert.deepEqual(findLeftovers('{"path":"/srv/people/alice/app"}', machine), ['/srv/people/alice']);
  assert.deepEqual(findLeftovers('{"path":"/Users/alice/app"}', machine), ['Users/alice']);
  assert.deepEqual(findLeftovers('{"text":"Alice and alice, /home/alice2"}', machine), []);
});

test('the search data keeps what the search reads and drops the rest', () => {
  const change = (name, isArchived) => ({
    name,
    path: `/p/${name}`,
    isArchived,
    proposal: 'dropped',
    fileGroups: [{ name: 'Core', folder: 'root', isCore: true, files: [{ name: 'proposal', path: 'proposal.md', absolutePath: '/p', content: 'text' }] }],
    otherFiles: [{ name: 'a.yaml', path: 'a.yaml', absolutePath: '/p/a', type: 'yaml', content: 'a: 1' }],
    specDeltas: [{ capability: 'x', content: 'delta', operations: [] }],
  });
  const data = toSearchData({
    project: { name: 'p', path: '/p', content: 'c', description: 'dropped' },
    specs: [{ name: 's', path: '/p/s', specContent: 'spec', lastModified: null, relatedChanges: [] }],
    changes: [change('now', false), change('then', true)],
  });
  const kept = (name, isArchived) => ({
    name,
    path: `/p/${name}`,
    isArchived,
    fileGroups: [{ name: 'Core', files: [{ name: 'proposal', path: 'proposal.md', content: 'text' }] }],
    otherFiles: [{ name: 'a.yaml', path: 'a.yaml', content: 'a: 1' }],
    specDeltas: [{ capability: 'x', content: 'delta' }],
  });
  assert.deepEqual(data, {
    project: { name: 'p', path: '/p', content: 'c' },
    specs: [{ name: 's', path: '/p/s', specContent: 'spec' }],
    changes: { active: [kept('now', false)], archived: [kept('then', true)] },
  });
});

test('demo files and demo code are found in a package', () => {
  assert.deepEqual(
    findDemoParts([
      { path: 'dist-frontend/assets/App.js', text: 'fetch("/api/specs")' },
      { path: 'README.md', text: 'npm run build:demo' },
      { path: 'dist-frontend/demo-data/specs.json', text: '{}' },
      { path: 'dist-frontend/assets/index.js', text: 'const folder="demo-data"' },
    ]),
    ['dist-frontend/demo-data/specs.json', 'dist-frontend/assets/index.js'],
  );
});
