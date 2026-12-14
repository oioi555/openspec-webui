import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  deriveSkillsStatus,
  deriveStoreStatus,
  deriveToolsStatus,
  skillsTone,
  toolsTone,
} from './projectStatusCore.ts';
import type { CommandAvailability, ProjectVersionStatusResponse } from './types/api.ts';

const PATH = '/p/a';

type Snapshot = ProjectVersionStatusResponse;

function snapshot(
  status: Snapshot['projects'][number]['status'],
  skillsScope?: 'project' | 'shared',
  machine: Snapshot['machineSkills']['status'] = 'up-to-date',
): Snapshot {
  return {
    currentCliVersion: '2.3.0',
    checkedAt: null,
    projects: [{ path: PATH, generationVersion: null, currentVersion: '2.3.0', status, skillsScope }],
    machineSkills: { status: machine, editedFiles: [], unverifiedFiles: [] },
  };
}

test('skills report their scope and the CLI version', () => {
  const current = { kind: 'current', cliVersion: '2.3.0' };
  assert.deepEqual(deriveSkillsStatus(snapshot('up-to-date', 'shared'), PATH), { ...current, scope: 'shared' });
  assert.deepEqual(deriveSkillsStatus(snapshot('up-to-date', 'project'), PATH), { ...current, scope: 'project' });
  assert.deepEqual(deriveSkillsStatus(snapshot('up-to-date'), PATH), { kind: 'none' });
});

test('old shared skills count only for projects that use them', () => {
  const kind = (...args: Parameters<typeof snapshot>) => deriveSkillsStatus(snapshot(...args), PATH).kind;
  assert.equal(kind('up-to-date', 'shared', 'update-available'), 'outdated');
  assert.equal(kind('up-to-date', 'project', 'update-available'), 'current');
  assert.equal(kind('update-available', 'project'), 'outdated');
  assert.equal(kind('legacy-cleanup', 'project'), 'legacy-cleanup');
});

test('skills are unknown until the check has finished', () => {
  assert.deepEqual(deriveSkillsStatus(null, PATH), { kind: 'unknown' });
  assert.deepEqual(deriveSkillsStatus(snapshot('up-to-date', 'shared'), '/p/missing'), { kind: 'unknown' });
  assert.deepEqual(deriveSkillsStatus(snapshot('unknown', 'shared'), PATH), { kind: 'unknown' });
  assert.equal(skillsTone(deriveSkillsStatus(snapshot('up-to-date', 'shared'), PATH)), 'success');
  assert.equal(skillsTone(deriveSkillsStatus(snapshot('update-available', 'project'), PATH)), 'warning');
  assert.equal(skillsTone({ kind: 'unknown' }), 'muted');
});

test('tools are named from the tool reference and unknown while detection is not ready', () => {
  const availability = {
    status: 'ready',
    integrations: [{ tool: 'claude' }, { tool: 'codex' }, { tool: 'claude' }],
  } as unknown as CommandAvailability;

  assert.deepEqual(deriveToolsStatus(availability, false, { claude: 'Claude Code' }), {
    kind: 'detected',
    names: ['Claude Code', 'codex'],
  });
  assert.deepEqual(deriveToolsStatus({ ...availability, integrations: [] }, false, {}), { kind: 'none' });
  assert.deepEqual(deriveToolsStatus(availability, true, {}), { kind: 'unknown' });
  assert.deepEqual(deriveToolsStatus({ ...availability, status: 'unavailable' }, false, {}), { kind: 'unknown' });
  assert.equal(toolsTone({ kind: 'detected', names: ['x'] }), 'info');
});

test('the Store row appears only with a relationship', () => {
  assert.equal(deriveStoreStatus(null), null);
  assert.equal(deriveStoreStatus({ isStoreRoot: false, pointerStoreId: null, referenceStoreIds: [] }), null);
  assert.deepEqual(deriveStoreStatus({ isStoreRoot: true, pointerStoreId: null, referenceStoreIds: [] }), {
    isStoreRoot: true,
    pointerStoreId: null,
    referenceCount: 0,
  });
  assert.deepEqual(deriveStoreStatus({ isStoreRoot: false, pointerStoreId: 'team', referenceStoreIds: ['a', 'b'] }), {
    isStoreRoot: false,
    pointerStoreId: 'team',
    referenceCount: 2,
  });
});

test('skillsUpdateCommand offers the update that applies to the project skills', async () => {
  const { skillsUpdateCommand } = await import('./projectStatusCore');
  const path = '/work/my app';
  assert.equal(skillsUpdateCommand({ kind: 'outdated', scope: 'shared', cliVersion: '2.4.0' }, path), 'openspec update');
  assert.equal(skillsUpdateCommand({ kind: 'outdated', scope: 'project', cliVersion: '2.4.0' }, path), "openspec update '/work/my app'");
  assert.equal(skillsUpdateCommand({ kind: 'legacy-cleanup', scope: 'project', cliVersion: '2.4.0' }, path), "openspec update --force '/work/my app'");
  assert.equal(skillsUpdateCommand({ kind: 'current', scope: 'shared', cliVersion: '2.4.0' }, path), null);
  assert.equal(skillsUpdateCommand({ kind: 'unknown' }, path), null);
  assert.equal(skillsUpdateCommand({ kind: 'none' }, path), null);
});
