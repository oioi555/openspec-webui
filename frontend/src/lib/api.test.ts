import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import {
  getLifecycleActions,
  getPathStatuses,
  getPlanningRootConfig,
  getPresetContext,
  getStoreCheckout,
  getToolCompatibilityReference,
  normalizeScopeSupport,
  normalizeToolNames,
  normalizeCommandAvailability,
  setActiveProjectContext,
} from './api';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  setActiveProjectContext(null);
});

test('normalizeCommandAvailability passes through a full additive payload', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    profile: 'core',
    workflows: ['propose', 'apply'],
    delivery: 'both',
    skillsScope: 'project',
    copilotCloud: true,
    integrations: [
      {
        tool: 'claude',
        delivery: 'commands',
        form: 'opsx-colon',
        example: '/opsx:propose',
        source: '.claude/commands/opsx/propose.md',
        sharedSkillTarget: 'zed',
      },
    ],
    forms: ['opsx-colon', 'skill-slash'],
    toolOptions: [
      { tool: 'Claude Code', form: 'opsx-colon' },
      { tool: 'Shared .agents', form: 'skill-slash' },
      { tool: 'Codex', form: 'skill-dollar' },
    ],
    error: null,
  });

  assert.deepEqual(normalized, {
    status: 'ready',
    profile: 'core',
    workflows: ['propose', 'apply'],
    delivery: 'both',
    skillsScope: 'project',
    copilotCloud: true,
    integrations: [
      {
        tool: 'claude',
        delivery: 'commands',
        form: 'opsx-colon',
        example: '/opsx:propose',
        source: '.claude/commands/opsx/propose.md',
        commands: null,
        skills: null,
        sharedSkillTarget: 'zed',
        scope: 'project',
      },
    ],
    forms: ['opsx-colon', 'skill-slash'],
    toolOptions: [
      { tool: 'Claude Code', form: 'opsx-colon' },
      { tool: 'Shared .agents', form: 'skill-slash' },
      { tool: 'Codex', form: 'skill-dollar' },
    ],
    error: null,
  });
});

test('normalizeCommandAvailability defaults additive fields when the server predates them', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    profile: 'core',
    workflows: ['propose', 'apply'],
    error: null,
  });

  assert.equal(normalized.status, 'ready');
  assert.equal(normalized.delivery, null);
  assert.deepEqual(normalized.integrations, []);
  assert.deepEqual(normalized.forms, []);
  assert.deepEqual(normalized.toolOptions, []);
});

test('normalizeCommandAvailability retains legacy shared-target metadata', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    workflows: ['propose'],
    integrations: [{
      tool: 'Shared .agents / Codex',
      delivery: 'skills',
      form: 'skill-slash',
      example: '/openspec-propose or $openspec-propose',
      source: '.agents/skills/openspec-propose/SKILL.md',
      sharedSkillTarget: 'legacy',
    }],
  });

  assert.equal(normalized.integrations[0]?.sharedSkillTarget, 'legacy');
});

test('normalizeCommandAvailability retains Antigravity shared-target metadata', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    workflows: ['propose'],
    integrations: [{
      tool: 'Antigravity',
      delivery: 'skills',
      form: 'skill-slash',
      example: '/openspec-propose',
      source: '.agents/skills/openspec-propose/SKILL.md',
      sharedSkillTarget: 'antigravity',
    }],
  });

  assert.equal(normalized.integrations[0]?.sharedSkillTarget, 'antigravity');
});

test('normalizeCommandAvailability ignores the retired availableExpandedCommands field', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    profile: 'core',
    workflows: ['propose', 'apply'],
    availableExpandedCommands: ['new', 'verify'],
    error: null,
  });

  assert.equal('availableExpandedCommands' in normalized, false);
  assert.deepEqual(normalized.workflows, ['propose', 'apply']);
});

test('normalizeCommandAvailability filters malformed integrations and form ids', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    profile: 'core',
    workflows: [],
    delivery: 'both',
    integrations: [
      { tool: 'claude', delivery: 'commands', form: 'opsx-colon', example: '/opsx:propose', source: 'a' },
      { tool: 'broken', delivery: 'bogus', form: 'nope', example: 42, source: 'b' },
      'not-an-object',
    ],
    forms: ['opsx-colon', 'unknown-form', 'skill-dollar', 'skill-prompt', 7],
    error: null,
  });

  assert.deepEqual(normalized.integrations, [
    { tool: 'claude', delivery: 'commands', form: 'opsx-colon', example: '/opsx:propose', source: 'a', commands: null, skills: null, scope: 'project' },
  ]);
  assert.deepEqual(normalized.forms, ['opsx-colon', 'skill-dollar', 'skill-prompt']);
});

test('normalizeCommandAvailability filters malformed tool options and unknown forms', () => {
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    profile: 'core',
    workflows: [],
    toolOptions: [
      { tool: 'Claude Code', form: 'opsx-colon' },
      { tool: 'SourceCraft Code Assistant for VS Code', form: 'skill-prompt' },
      { tool: 'Broken', form: 'not-a-form' },
      { tool: 42, form: 'skill-slash' },
      'not-an-object',
    ],
    error: null,
  });

  assert.deepEqual(normalized.toolOptions, [
    { tool: 'Claude Code', form: 'opsx-colon' },
    { tool: 'SourceCraft Code Assistant for VS Code', form: 'skill-prompt' },
  ]);
});

test('normalizeCommandAvailability degrades malformed payloads to unavailable', () => {
  assert.deepEqual(normalizeCommandAvailability(null), {
    status: 'unavailable',
    profile: null,
    workflows: [],
    delivery: null,
    skillsScope: null,
    copilotCloud: false,
    integrations: [],
    forms: [],
    toolOptions: [],
    error: null,
  });

  const normalized = normalizeCommandAvailability({ status: 'bogus', workflows: 'nope', skillsScope: 'global', copilotCloud: 'yes' });
  assert.equal(normalized.skillsScope, null);
  assert.equal(normalized.copilotCloud, false);
  assert.equal(normalized.status, 'unavailable');
  assert.deepEqual(normalized.workflows, []);
  assert.equal(normalized.error, null);
});

test('getToolCompatibilityReference loads project-independent reference data', async () => {
  const requests: Request[] = [];
  const fixture = {
    officialDefinitions: [],
    officialSource: {
      version: 'v1.10.0',
      url: 'https://example.test/supported-tools',
      verifiedAt: '2026-08-20',
    },
    sharedCompatibility: [],
    toolNames: { claude: 'Claude Code', kimi: 'Kimi Code' },
    scopeSupport: {
      source: { openspecTag: 'v2.1.1', skillsVersion: '1.8.1' },
      tools: {
        claude: { kind: 'linked', globalDir: '.claude/skills', env: { name: 'CLAUDE_CONFIG_DIR', path: 'skills' } },
        eve: { kind: 'project-only' },
        cursor: { kind: 'universal' },
      },
    },
  };
  globalThis.fetch = async (input, init) => {
    requests.push(new Request(new URL(String(input), 'http://localhost'), init));
    return new Response(JSON.stringify(fixture), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  setActiveProjectContext('active-project');

  assert.deepEqual(await getToolCompatibilityReference(), fixture);
  assert.equal(requests[0]?.url.endsWith('/api/tool-reference'), true);
  assert.equal(requests[0]?.headers.has('X-Project-Id'), false);
});

test('getLifecycleActions is scoped to the active project', async () => {
  const requests: Request[] = [];
  globalThis.fetch = async (input, init) => {
    requests.push(new Request(new URL(String(input), 'http://localhost'), init));
    return new Response(JSON.stringify({ status: 'unavailable' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  setActiveProjectContext('active-project');

  assert.deepEqual(await getLifecycleActions(), { status: 'unavailable' });
  assert.equal(requests[0]?.url.endsWith('/api/lifecycle-actions'), true);
  assert.equal(requests[0]?.headers.get('X-Project-Id'), 'active-project');
});

test('tool-reference guards drop malformed names and scope entries', () => {
  assert.deepEqual(normalizeToolNames({ claude: 'Claude Code', bad: '', worse: 3 }), { claude: 'Claude Code' });
  assert.deepEqual(normalizeToolNames(null), {});
  assert.deepEqual(
    normalizeScopeSupport({
      source: { openspecTag: 'v2.1.1', skillsVersion: '1.8.1' },
      tools: {
        claude: { kind: 'linked', globalDir: '.claude/skills', env: { name: 'CLAUDE_CONFIG_DIR' } },
        lost: { kind: 'linked' },
        odd: { kind: 'global' },
        eve: { kind: 'project-only', globalDir: 'ignored' },
      },
    }),
    {
      source: { openspecTag: 'v2.1.1', skillsVersion: '1.8.1' },
      tools: { claude: { kind: 'linked', globalDir: '.claude/skills' }, eve: { kind: 'project-only' } },
    }
  );
  assert.deepEqual(normalizeScopeSupport(undefined), { source: { openspecTag: '', skillsVersion: '' }, tools: {} });
});

test('normalizeCommandAvailability normalizes scope and sharedSkillTargets', () => {
  const base = {
    delivery: 'skills',
    form: 'skill-slash',
    example: '/openspec-propose',
    source: '.agents/skills/openspec-propose/SKILL.md',
  };
  const normalized = normalizeCommandAvailability({
    status: 'ready',
    workflows: ['propose'],
    integrations: [
      { ...base, tool: 'a', scope: 'global', sharedSkillTarget: 'multi', sharedSkillTargets: ['codex', 3, 'kimi'] },
      { ...base, tool: 'b', scope: 'weird', sharedSkillTarget: 'bogus', sharedSkillTargets: [1, null] },
      { ...base, tool: 'c', sharedSkillTargets: 'codex' },
    ],
  });

  const [a, b, c] = normalized.integrations;
  assert.equal(a?.scope, 'global');
  assert.equal(a?.sharedSkillTarget, 'multi');
  assert.deepEqual(a?.sharedSkillTargets, ['codex', 'kimi']);
  assert.equal(b?.scope, 'project');
  assert.equal(b?.sharedSkillTarget, undefined);
  assert.equal('sharedSkillTargets' in b!, false);
  assert.equal(c?.scope, 'project');
  assert.equal('sharedSkillTargets' in c!, false);
});

test('getPlanningRootConfig is scoped to the active project', async () => {
  const requests: Request[] = [];
  globalThis.fetch = async (input, init) => {
    requests.push(new Request(new URL(String(input), 'http://localhost'), init));
    return new Response(JSON.stringify({ status: 'error', code: 'no_registered_stores', message: 'Unknown store.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  setActiveProjectContext('active-project');

  assert.deepEqual(await getPlanningRootConfig(), { status: 'error', code: 'no_registered_stores', message: 'Unknown store.' });
  assert.equal(requests[0]?.url.endsWith('/api/planning-root-config'), true);
  assert.equal(requests[0]?.headers.get('X-Project-Id'), 'active-project');
});

test('getPresetContext is scoped to the active project', async () => {
  const requests: Request[] = [];
  globalThis.fetch = async (input, init) => {
    requests.push(new Request(new URL(String(input), 'http://localhost'), init));
    return new Response(JSON.stringify({ status: 'ok', preset: 'strict-tdd', context: 'Use TDD.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  setActiveProjectContext('active-project');

  assert.deepEqual(await getPresetContext(), { status: 'ok', preset: 'strict-tdd', context: 'Use TDD.' });
  assert.equal(requests[0]?.url.endsWith('/api/preset-context'), true);
  assert.equal(requests[0]?.headers.get('X-Project-Id'), 'active-project');
});

test('getStoreCheckout and getPathStatuses are scoped to the active project', async () => {
  const requests: Request[] = [];
  globalThis.fetch = async (input, init) => {
    const request = new Request(new URL(String(input), 'http://localhost'), init);
    requests.push(request);
    const body = request.url.endsWith('/api/path-status') ? { statuses: { 'a.md': true } } : { kind: 'unavailable' };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  setActiveProjectContext('active-project');

  assert.deepEqual(await getStoreCheckout(), { kind: 'unavailable' });
  assert.deepEqual(await getPathStatuses(['a.md']), { 'a.md': true });
  assert.deepEqual(
    requests.map((request) => [new URL(request.url).pathname, request.headers.get('X-Project-Id')]),
    [['/api/store-checkout', 'active-project'], ['/api/path-status', 'active-project']],
  );
});
