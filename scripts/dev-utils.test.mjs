import assert from 'node:assert/strict';
import test from 'node:test';
import { join } from 'node:path';

import { nestedNpmEnv, repoRoot, resolveLocalBin, resolveNpmCommand, withFlag } from './dev-utils.mjs';

test('withFlag adds a missing flag only once', () => {
  assert.deepEqual(withFlag(['--port', '4444'], '--no-open'), ['--port', '4444', '--no-open']);
  assert.deepEqual(withFlag(['--no-open'], '--no-open'), ['--no-open']);
});

test('resolveLocalBin points to the package JS bin entry, never a .cmd shim', () => {
  assert.equal(resolveLocalBin('vite'), join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js'));
  assert.equal(resolveLocalBin('tsc'), join(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc'));
  assert.equal(resolveLocalBin('tsx'), join(repoRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'));
  assert.equal(
    resolveLocalBin('paraglide-js'),
    join(repoRoot, 'node_modules', '@inlang', 'paraglide-js', 'bin', 'run.js'),
  );
});

test('resolveLocalBin returns null for unknown tools', () => {
  assert.equal(resolveLocalBin('definitely-not-installed-tool'), null);
});

test('resolveNpmCommand runs the npm JS entry when it is known, on every platform', () => {
  for (const platform of ['linux', 'win32']) {
    assert.deepEqual(resolveNpmCommand(['audit', '--json'], { npmExecPath: '/npm/bin/npm-cli.js', platform }), {
      command: process.execPath,
      args: ['/npm/bin/npm-cli.js', 'audit', '--json'],
      shell: false,
    });
  }
});

test('resolveNpmCommand falls back to a quoted npm.cmd shell command on Windows', () => {
  for (const npmExecPath of ['', 'C:\\npm\\npm.cmd']) {
    assert.deepEqual(resolveNpmCommand(['audit', '--json'], { npmExecPath, platform: 'win32' }), {
      command: 'npm.cmd',
      args: ['"audit"', '"--json"'],
      shell: true,
    });
  }
});

test('resolveNpmCommand uses plain npm elsewhere', () => {
  assert.deepEqual(resolveNpmCommand(['audit', '--json'], { npmExecPath: '', platform: 'linux' }), {
    command: 'npm',
    args: ['audit', '--json'],
    shell: false,
  });
});

test('nestedNpmEnv drops the parent npm policy and keeps everything else', () => {
  const env = {
    PATH: '/bin',
    npm_config_registry: 'https://registry.example',
    npm_config_allow_scripts: 'esbuild',
    npm_config_dry_run: 'true',
    NPM_CONFIG_ALLOW_SCRIPTS: 'esbuild',
    NPM_CONFIG_DRY_RUN: 'true',
  };
  assert.deepEqual(nestedNpmEnv(env), { PATH: '/bin', npm_config_registry: 'https://registry.example' });
  assert.equal(env.npm_config_dry_run, 'true');
});
