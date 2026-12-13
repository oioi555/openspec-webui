import * as m from './paraglide/messages.js';
import { t } from './i18n';
import type { SkillsStatus } from './projectStatusCore';

type KnownSkillsStatus = Extract<SkillsStatus, { scope: 'shared' | 'project' }>;

/** The skills' version state alone: `v2.4.0`, an update to make, or leftover 1.x files. */
export function skillsVersionText(status: KnownSkillsStatus): string {
  const version = status.cliVersion ?? '?';
  if (status.kind === 'current') return `v${version}`;
  if (status.kind === 'outdated') return t(m.project_status_skills_outdated, { version });
  return t(m.project_status_skills_legacy);
}

/** One line on the project's OpenSpec skills, for the Outline Panel. */
export function skillsStatusText(status: SkillsStatus): string {
  if (status.kind === 'unknown') return t(m.project_status_unknown);
  if (status.kind === 'none') return t(m.project_status_skills_none);

  const state = skillsVersionText(status);
  return status.scope === 'shared'
    ? t(m.project_status_skills_shared, { status: state })
    : t(m.project_status_skills_project, { status: state });
}
