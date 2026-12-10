import assert from 'node:assert/strict';
import { test } from 'node:test';

import { localFileAction, openLocalFileWith, openLocalFolderWith } from './localFiles';

function recorder() {
  const calls: Array<[string, string]> = [];
  return {
    calls,
    deps: {
      navigate: (url: string) => calls.push(['navigate', url]),
      copyPath: (path: string) => calls.push(['copy', path]),
    },
  };
}

test('openLocalFileWith opens the editor URL with the line', () => {
  const { calls, deps } = recorder();
  const action = openLocalFileWith('/repo/openspec/config.yaml', 12, { openFilesWith: 'vscode', customEditorTemplate: '' }, deps);
  assert.equal(action, 'editor');
  assert.deepEqual(calls, [['navigate', 'vscode://file/repo/openspec/config.yaml:12']]);
});

test('openLocalFileWith uses line 1 without a line', () => {
  const { calls, deps } = recorder();
  openLocalFileWith('/repo/a.ts', null, { openFilesWith: 'custom', customEditorTemplate: 'ed://open?f={path}&l={line}' }, deps);
  assert.deepEqual(calls, [['navigate', 'ed://open?f=%2Frepo%2Fa.ts&l=1']]);
});

test('openLocalFileWith copies the path with the copy preference or an invalid template', () => {
  const copy = recorder();
  assert.equal(openLocalFileWith('/repo/a.ts', 3, { openFilesWith: 'copy', customEditorTemplate: '' }, copy.deps), 'copy');
  assert.deepEqual(copy.calls, [['copy', '/repo/a.ts']]);

  const invalid = recorder();
  assert.equal(openLocalFileWith('/repo/a.ts', 3, { openFilesWith: 'custom', customEditorTemplate: 'nope' }, invalid.deps), 'copy');
  assert.deepEqual(invalid.calls, [['copy', '/repo/a.ts']]);
});

test('localFileAction follows the preference', () => {
  assert.equal(localFileAction({ openFilesWith: 'copy', customEditorTemplate: '' }), 'copy');
  assert.equal(localFileAction({ openFilesWith: 'zed', customEditorTemplate: '' }), 'editor');
  assert.equal(localFileAction({ openFilesWith: 'custom', customEditorTemplate: '' }), 'copy');
});

test('openLocalFolderWith opens a folder without a line, or does nothing without an editor', () => {
  const urls: string[] = [];
  const navigate = (url: string) => urls.push(url);
  assert.equal(openLocalFolderWith('/repo/my app', { openFilesWith: 'vscode', customEditorTemplate: '' }, navigate), true);
  assert.equal(openLocalFolderWith('/repo', { openFilesWith: 'custom', customEditorTemplate: 'ed://open?f={path}&l={line}' }, navigate), true);
  assert.equal(openLocalFolderWith('/repo', { openFilesWith: 'copy', customEditorTemplate: '' }, navigate), false);
  assert.deepEqual(urls, ['vscode://file/repo/my%20app', 'ed://open?f=%2Frepo&l=1']);
});
