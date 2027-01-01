#!/usr/bin/env node

/**
 * Build the browser demo into `dist-demo/`: the frontend with `frontend/src/demo`
 * in place of the local server, and the answers of a real server to the
 * frontend's requests. The server runs on a temporary project with a home
 * folder of its own, so neither the real home nor this repository is touched.
 */

import { execFile, spawn } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, utimes, writeFile } from 'node:fs/promises';
import { homedir, tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

import { compileI18n } from './compile-i18n.mjs';
import { findLeftovers, neutralize, toSearchData } from './demo-data.mjs';
import { ensureLocalBins, repoRoot, spawnLocalBin, waitForExit } from './dev-utils.mjs';

const execFileAsync = promisify(execFile);

const OUT_DIR = join(repoRoot, 'dist-demo');
const SAMPLES_DIR = join(repoRoot, 'demo', 'changes');
const RECORDING = JSON.parse(await readFile(join(repoRoot, 'frontend', 'src', 'demo', 'recording.json'), 'utf8'));

const DEMO_HOME = '/home/you';
const TOOLS = ['claude', 'codex', 'antigravity-cli'];
const WORKFLOWS = ['propose', 'explore', 'apply', 'update', 'sync', 'archive', 'verify'];
const DAY_MS = 24 * 60 * 60 * 1000;
/** How long before the build each sample was created, so that it looks current. */
const SAMPLE_AGE_DAYS = { 'demo-show-reading-time': 3, 'demo-add-bookmarks': 1 };

function localDay(time) {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

async function git(args, options = {}) {
  const { stdout } = await execFileAsync('git', args, { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024, ...options });
  return stdout;
}

/** Copy the tracked OpenSpec files, dated by the last commit that touched them. */
async function copyOpenSpecFiles(project) {
  const files = (await git(['ls-files', '-z', '--', 'openspec'])).split('\0').filter(Boolean);
  const dates = new Map();
  let date = null;
  for (const line of (await git(['-c', 'core.quotepath=off', 'log', '--no-renames', '--name-only', '--format=@%ct', '--', 'openspec'])).split('\n')) {
    if (line.startsWith('@')) date = new Date(Number(line.slice(1)) * 1000);
    else if (line && !dates.has(line)) dates.set(line, date);
  }

  for (const file of files) {
    const target = join(project, file);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(repoRoot, file), target);
    const modified = dates.get(file) ?? new Date();
    await utimes(target, modified, modified);
  }
}

async function addSamples(project) {
  for (const name of await readdir(SAMPLES_DIR)) {
    const created = Date.now() - (SAMPLE_AGE_DAYS[name] ?? 1) * DAY_MS;
    const target = join(project, 'openspec', 'changes', name);
    await cp(join(SAMPLES_DIR, name), target, { recursive: true });
    await writeFile(join(target, '.openspec.yaml'), `schema: spec-driven\ncreated: ${localDay(created)}\n`);
  }
}

async function prepareProject(home, project, env) {
  await copyOpenSpecFiles(project);

  const config = join(home, '.config', 'openspec');
  await mkdir(config, { recursive: true });
  await writeFile(join(config, 'config.json'), JSON.stringify({ profile: 'custom', workflows: WORKFLOWS }));
  await execFileAsync('openspec', ['init', '--tools', TOOLS.join(','), '--no-animation'], { cwd: project, env });

  const inProject = { cwd: project, env };
  await git(['init', '--quiet', '--initial-branch', 'main'], inProject);
  await git(['add', '--all'], inProject);
  await git(
    ['-c', 'user.name=Demo', '-c', 'user.email=demo@example.invalid', 'commit', '--quiet', '--message', 'docs: add specs and archived changes'],
    inProject,
  );
  // Left uncommitted: work in progress shows up in the project's Git state.
  await addSamples(project);
}

/** Run the server on the project until `use` has its answers. */
async function withServer(project, env, use) {
  const server = spawn(
    process.execPath,
    ['--import', import.meta.resolve('tsx'), join(repoRoot, 'src', 'cli', 'index.ts'), '--no-open', '--port', '0'],
    { cwd: project, env, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const exited = new Promise((resolve) => server.once('exit', resolve));

  try {
    const url = await new Promise((resolve, reject) => {
      let output = '';
      server.stdout.on('data', (chunk) => {
        output += chunk;
        const match = output.match(/running at (http:\/\/127\.0\.0\.1:\d+)/);
        if (match) resolve(match[1]);
      });
      server.once('error', reject);
      void exited.then(() => reject(new Error(`The server stopped before it was ready:\n${output}`)));
    });
    return await use(url);
  } finally {
    server.kill('SIGTERM');
    await exited;
  }
}

/** Answers by file name, in the layout the demo requests them. */
async function recordAnswers(url) {
  const ask = async (path, init) => {
    const response = await fetch(`${url}/api${path}`, init);
    if (!response.ok) throw new Error(`${path} answered ${response.status}: ${await response.text()}`);
    return response.json();
  };

  // The snapshots stay empty until the first check has finished.
  await ask('/version-status/refresh', { method: 'POST' });
  await ask('/project-version-status/refresh', { method: 'POST' });

  const answers = new Map();
  for (const path of RECORDING.requests) {
    answers.set(path.slice(1), await ask(path));
  }
  answers.set('validate', await ask('/validate', { method: 'POST' }));

  const specs = [];
  for (const { name } of answers.get('specs').specs) {
    const answer = await ask(`/specs/${encodeURIComponent(name)}`);
    answers.set(`specs/${name}`, answer);
    specs.push(answer.spec);
  }

  const changes = [];
  const { active, archived } = answers.get('changes');
  for (const { name } of [...active, ...archived]) {
    const answer = await ask(`/changes/${encodeURIComponent(name)}`);
    answers.set(`changes/${name}`, answer);
    changes.push(answer.change);
  }

  answers.set('search', toSearchData({ project: answers.get('project').project, specs, changes }));
  return answers;
}

/** A demo without its main points is worse than a failed build. */
function checkAnswers(answers, samples) {
  const { availability } = answers.get('commands/availability');
  const tools = availability.integrations.map((integration) => integration.tool);
  if (availability.status !== 'ready' || tools.length < TOOLS.length) {
    throw new Error(`Expected commands for ${TOOLS.join(', ')}, but found: ${tools.join(', ') || 'none'} (${availability.error ?? availability.status})`);
  }

  const active = answers.get('changes').active.map((change) => change.name);
  const missing = samples.filter((name) => !active.includes(name));
  if (missing.length > 0) throw new Error(`Sample changes are missing: ${missing.join(', ')}`);

  const validation = answers.get('validate');
  if (validation.status !== 'passed') {
    throw new Error(`The demo data is not valid: ${validation.failedItems.map((item) => item.id).join(', ')}`);
  }
}

async function record() {
  // Resolved, because the server reports real paths (`/var` is a link on macOS).
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'openspec-webui-demo-')));
  try {
    const home = join(temp, 'home');
    const project = join(home, 'projects', 'openspec-webui');
    await mkdir(project, { recursive: true });

    // Only what the tools need: nothing may point at the real home or its settings.
    const env = {
      PATH: process.env.PATH,
      HOME: home,
      XDG_CONFIG_HOME: join(home, '.config'),
      OPENSPEC_TELEMETRY: '0',
      DO_NOT_TRACK: '1',
    };
    await prepareProject(home, project, env);
    const answers = await withServer(project, env, recordAnswers);
    checkAnswers(answers, await readdir(SAMPLES_DIR));

    const replacements = [
      [home, DEMO_HOME],
      [homedir(), DEMO_HOME],
      [answers.get('projects').activeProjectId, RECORDING.projectId],
    ];
    const machine = { paths: [temp, homedir()], user: userInfo().username };
    let size = 0;
    for (const [name, answer] of answers) {
      const text = JSON.stringify(neutralize(answer, replacements));
      const leftovers = findLeftovers(text, machine);
      if (leftovers.length > 0) throw new Error(`${name}.json still carries ${leftovers.join(', ')}`);

      const file = join(OUT_DIR, RECORDING.folder, `${name}.json`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, text);
      size += text.length;
    }
    console.log(`Recorded ${answers.size} answers (${(size / 1024 / 1024).toFixed(1)} MB).`);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (process.platform === 'win32') {
  console.error('The demo is built on Linux or macOS only.');
  process.exit(1);
}

ensureLocalBins(['tsx', 'vite', 'paraglide-js']);
if ((await compileI18n()) !== 0) process.exit(1);

const vite = spawnLocalBin('vite', ['build', '--config', 'frontend/vite.demo.config.ts']);
if ((await waitForExit(vite, 'vite build')).code !== 0) process.exit(1);

await record();
console.log(`Demo built in ${OUT_DIR}`);
