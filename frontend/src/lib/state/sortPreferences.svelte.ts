/** Sort control choices remembered in this browser; see `sortPreferencesCore.ts`. */

import type { ExplorerSortMode } from '$lib/components/shared/explorer-section/sort-utils';
import {
  SORT_PREFERENCES_STORAGE_KEY,
  parseSortPreferences,
  serializeSortPreferences,
  type SortControl,
} from './sortPreferencesCore';

export type { SortControl } from './sortPreferencesCore';

function load() {
  try {
    return parseSortPreferences(typeof localStorage === 'undefined' ? null : localStorage.getItem(SORT_PREFERENCES_STORAGE_KEY));
  } catch {
    return parseSortPreferences(null);
  }
}

function createSortPreferencesStore() {
  const state = $state(load());

  return {
    get(control: SortControl): ExplorerSortMode {
      return state[control];
    },
    set(control: SortControl, mode: ExplorerSortMode) {
      state[control] = mode;
      try {
        localStorage.setItem(SORT_PREFERENCES_STORAGE_KEY, serializeSortPreferences({ ...state }));
      } catch {
        // Storage unavailable: keep the choice for this session only.
      }
    },
  };
}

export const sortPreferencesStore = createSortPreferencesStore();
