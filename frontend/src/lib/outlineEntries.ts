import { countDeltaOperations } from '../../../src/shared/delta-counts.ts';
import { deltaHeadingIdPrefix, extractMarkdownHeadings, type MarkdownHeading } from './markdown';
import { slugifyHeading } from './markdownLinks';
import { entriesFromHeadings, type AffectedSpecEntry, type OutlineEntry } from './state/outlineCore';
import type { SpecDelta } from './types/api';
import { FIXED_LABELS } from './uiText';

const REQUIREMENT_PREFIX = /^Requirement:\s*/i;

function shortenRequirement(heading: MarkdownHeading): MarkdownHeading {
  return { ...heading, text: heading.text.replace(REQUIREMENT_PREFIX, '') };
}

/** Outline of a main spec: its `##` sections and `###` requirements, without the title or scenarios. */
export function specOutlineEntries(content: string): OutlineEntry[] {
  const headings = extractMarkdownHeadings(content)
    .filter((heading) => heading.depth === 2 || heading.depth === 3)
    .map(shortenRequirement);
  return entriesFromHeadings(headings);
}

/** Outline of a change document: headings down to `###`. */
export function documentOutlineEntries(content: string): OutlineEntry[] {
  const headings = extractMarkdownHeadings(content)
    .filter((heading) => heading.depth <= 3)
    .map(shortenRequirement);
  return entriesFromHeadings(headings);
}

/** DOM id of the element wrapping one capability's delta in the Change viewer. */
export function deltaElementId(capability: string): string {
  return `delta-${slugifyHeading(capability.replace(/\//g, '-'))}`;
}

/**
 * Outline of the Change viewer's spec delta list: one entry per capability,
 * with that delta's requirements below it. `reveal(index)` expands a delta.
 */
export function deltaOutlineEntries(
  deltas: readonly SpecDelta[],
  reveal: (index: number) => void | Promise<void>,
): OutlineEntry[] {
  return deltas.flatMap((delta, index) => {
    const show = () => reveal(index);
    const requirements = extractMarkdownHeadings(delta.content, deltaHeadingIdPrefix(delta.capability))
      .filter((heading) => heading.depth === 3)
      .map((heading) => ({
        id: heading.id,
        label: heading.text.replace(REQUIREMENT_PREFIX, ''),
        level: 2,
        reveal: show,
      }));
    return [{ id: deltaElementId(delta.capability), label: delta.capability, level: 1, reveal: show }, ...requirements];
  });
}

/** Affected Specs of a change, sorted by capability path. */
export function affectedSpecEntries(
  deltas: readonly SpecDelta[],
  existingSpecNames: ReadonlySet<string>,
): AffectedSpecEntry[] {
  return [...deltas]
    .sort((a, b) => a.capability.localeCompare(b.capability))
    .map((delta) => ({
      capability: delta.capability,
      counts: countDeltaOperations(delta.operations),
      isNew: !existingSpecNames.has(delta.capability),
      deltaEntryId: deltaElementId(delta.capability),
    }));
}

/** DOM ids of the Dashboard cards listed in the outline. */
export const DASHBOARD_OUTLINE_IDS = {
  activeChanges: 'dashboard-active-changes',
  recentActivity: 'dashboard-recent-activity',
} as const;

/** DOM ids of the Project Setup sections listed in the outline. */
export const PROJECT_SETUP_OUTLINE_IDS = {
  skillsAndTools: 'project-setup-skills-and-tools',
  store: 'project-setup-store',
  planningContext: 'project-setup-planning-context',
} as const;

/**
 * Parts of the planning context, in display order. The first three sit in the
 * Planning Context card; the rest are cards of their own, one per config item.
 */
export const PLANNING_SUBSECTIONS = [
  'parseErrors',
  'rawConfig',
  'legacyProjectDoc',
  'presets',
  'aiContext',
  'artifactRules',
  'operationGuidance',
  'workflowSchema',
  'lifecycleActions',
] as const;

export type PlanningSubsection = (typeof PLANNING_SUBSECTIONS)[number];

/** Config items shown as cards of their own, beside the Planning Context card. */
export const PLANNING_ITEM_CARDS: ReadonlySet<PlanningSubsection> = new Set([
  'presets',
  'aiContext',
  'artifactRules',
  'operationGuidance',
  'workflowSchema',
  'lifecycleActions',
]);

/** DOM id of a planning context subsection. */
export function planningSubsectionId(subsection: PlanningSubsection): string {
  return `planning-${subsection.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** Outline of the Dashboard: one entry per card, in display order. */
export function dashboardOutlineEntries(options: { hasRecentActivity: boolean }): OutlineEntry[] {
  const entries: OutlineEntry[] = [
    { id: DASHBOARD_OUTLINE_IDS.activeChanges, label: FIXED_LABELS.dashboard.activeChanges, level: 1 },
  ];
  if (options.hasRecentActivity) {
    entries.push({ id: DASHBOARD_OUTLINE_IDS.recentActivity, label: FIXED_LABELS.dashboard.recentActivity, level: 1 });
  }
  return entries;
}

/**
 * Outline of Project Setup, in the order a project is set up: Skills & Tools,
 * the Store section when shown, the Planning Context card with its shown parts
 * below it, then one top-level entry per shown config item card.
 */
export function projectSetupOutlineEntries(options: {
  hasSkillsAndTools?: boolean;
  hasStore: boolean;
  hasPlanningContext: boolean;
  planningSubsections?: readonly PlanningSubsection[];
}): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  if (options.hasSkillsAndTools) {
    entries.push({ id: PROJECT_SETUP_OUTLINE_IDS.skillsAndTools, label: FIXED_LABELS.common.skillsAndTools, level: 1 });
  }
  if (options.hasStore) {
    entries.push({ id: PROJECT_SETUP_OUTLINE_IDS.store, label: FIXED_LABELS.dashboard.storeRelationship, level: 1 });
  }
  if (options.hasPlanningContext) {
    entries.push({ id: PROJECT_SETUP_OUTLINE_IDS.planningContext, label: FIXED_LABELS.dashboard.planningContext, level: 1 });
    const shown = new Set(options.planningSubsections ?? []);
    for (const subsection of PLANNING_SUBSECTIONS) {
      if (shown.has(subsection)) {
        const level = PLANNING_ITEM_CARDS.has(subsection) ? 1 : 2;
        entries.push({ id: planningSubsectionId(subsection), label: FIXED_LABELS.dashboard[subsection], level });
      }
    }
  }
  return entries;
}
