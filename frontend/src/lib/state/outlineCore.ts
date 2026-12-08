import type { DeltaOperationCounts, ProjectEntry, SpecRelatedChange } from '../types/api';

/** One entry of the Outline Panel; `id` is the DOM id of the section's element. */
export interface OutlineEntry {
  id: string;
  label: string;
  /** 1 = top level; deeper levels are indented. */
  level: number;
  /** Make the element present (e.g. expand a collapsed section) before scrolling to it. */
  reveal?: () => void | Promise<void>;
}

export interface AffectedSpecEntry {
  capability: string;
  counts: DeltaOperationCounts;
  /** True when no main spec exists for the capability yet. */
  isNew: boolean;
  /** Outline entry id of the capability's delta in the Change viewer. */
  deltaEntryId: string;
}

export interface ProjectListEntry {
  id: string;
  label: string;
  path: string;
  isActive: boolean;
}

export type OutlineRelated =
  | { kind: 'spec-history'; capability: string; changes: SpecRelatedChange[] }
  | { kind: 'affected-specs'; changeName: string; specs: AffectedSpecEntry[] }
  | { kind: 'projects'; projects: ProjectListEntry[] };

export interface OutlineContent {
  entries: OutlineEntry[];
  related?: OutlineRelated;
}

/** Distance from the top of the scroll root at which a heading counts as passed. */
export const OUTLINE_ACTIVE_OFFSET = 24;

/**
 * The current outline entry: the last one whose element top is at or above
 * `threshold` (relative to the scroll root's visible top), else the first.
 * `tops` must be in document order; entries with no element are skipped.
 */
export function pickCurrentEntry(
  tops: Array<{ id: string; top: number | null }>,
  threshold = OUTLINE_ACTIVE_OFFSET
): string | null {
  let current: string | null = null;
  let first: string | null = null;

  for (const { id, top } of tops) {
    if (top === null) {
      continue;
    }
    first ??= id;
    if (top <= threshold) {
      current = id;
    }
  }

  return current ?? first;
}

/**
 * Build outline entries from rendered headings. Levels are normalized so the
 * shallowest heading present becomes level 1.
 */
export function entriesFromHeadings(headings: Array<{ id: string; text: string; depth: number }>): OutlineEntry[] {
  const withIds = headings.filter((heading) => heading.id && heading.text.trim());
  if (withIds.length === 0) {
    return [];
  }

  const minDepth = Math.min(...withIds.map((heading) => heading.depth));
  return withIds.map((heading) => ({
    id: heading.id,
    label: heading.text.trim(),
    level: heading.depth - minDepth + 1,
  }));
}

const EMPTY_OUTLINE: OutlineContent = { entries: [] };

/** The outline to show: only what the active tab itself published. */
export function selectOutline(contents: Record<string, OutlineContent>, activeTabId: string): OutlineContent {
  return contents[activeTabId] ?? EMPTY_OUTLINE;
}

/** Registered projects for the Dashboard's Projects list, most recently opened first. */
export function projectListEntries(projects: readonly ProjectEntry[], activeProjectId: string | null): ProjectListEntry[] {
  return [...projects]
    .sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
    .map((project) => ({
      id: project.id,
      label: project.label,
      path: project.path,
      isActive: project.id === activeProjectId,
    }));
}
