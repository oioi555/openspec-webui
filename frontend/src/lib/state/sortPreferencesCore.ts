/**
 * Remembered Date/Name choices of the sort controls, kept in browser storage.
 * Free of DOM and store imports so it can be unit tested.
 */

import type { ExplorerSortMode } from '$lib/components/shared/explorer-section/sort-utils';

export const SORT_PREFERENCES_STORAGE_KEY = 'openspec-sort-modes';

/** Each sort control with the order it uses until the operator picks another. */
export const SORT_DEFAULTS = {
  projects: 'name',
  specs: 'name',
  explorerActiveChanges: 'date',
  explorerArchive: 'date',
  dashboardActiveChanges: 'date',
  dashboardRecentActivity: 'date',
  timelineSpecs: 'date',
  timelineChanges: 'date',
} as const satisfies Record<string, ExplorerSortMode>;

export type SortControl = keyof typeof SORT_DEFAULTS;
export type SortPreferences = Record<SortControl, ExplorerSortMode>;

export function createDefaultSortPreferences(): SortPreferences {
  return { ...SORT_DEFAULTS };
}

function isSortMode(value: unknown): value is ExplorerSortMode {
  return value === 'date' || value === 'name';
}

/** Read stored preferences; a missing, malformed, or unknown value falls back to its default. */
export function parseSortPreferences(raw: string | null): SortPreferences {
  const preferences = createDefaultSortPreferences();
  if (!raw) return preferences;
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return preferences;
  }
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return preferences;
  for (const control of Object.keys(SORT_DEFAULTS) as SortControl[]) {
    const value = (stored as Record<string, unknown>)[control];
    if (isSortMode(value)) preferences[control] = value;
  }
  return preferences;
}

export function serializeSortPreferences(preferences: SortPreferences): string {
  return JSON.stringify(preferences);
}
