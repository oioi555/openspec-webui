/**
 * Opening local files according to the "Open files with" preference.
 * Free of DOM and store imports so it can be unit tested; see
 * `localFileActions.ts` for the version bound to the app's stores.
 */

import { buildEditorFolderUrl, buildEditorUrl, type OpenFilesWith } from './markdownLinks';

export interface LocalFilePreferences {
  openFilesWith: OpenFilesWith;
  customEditorTemplate: string;
}

export interface LocalFileOpenDeps {
  /** Navigate the browser to an editor URL. */
  navigate(url: string): void;
  /** Copy the path and confirm it to the user. */
  copyPath(path: string): void;
}

/** `editor` when the preferences produce an editor URL, otherwise `copy`. */
export type LocalFileAction = 'editor' | 'copy';

/** What opening a local file does with these preferences. */
export function localFileAction(preferences: LocalFilePreferences): LocalFileAction {
  const url = buildEditorUrl(preferences.openFilesWith, '/', null, preferences.customEditorTemplate);
  return url ? 'editor' : 'copy';
}

/** Open `path` (at `line`, when given) in the editor, or copy the path when no editor URL is available. */
export function openLocalFileWith(
  path: string,
  line: number | null,
  preferences: LocalFilePreferences,
  deps: LocalFileOpenDeps,
): LocalFileAction {
  const url = buildEditorUrl(preferences.openFilesWith, path, line, preferences.customEditorTemplate);
  if (url) {
    deps.navigate(url);
    return 'editor';
  }
  deps.copyPath(path);
  return 'copy';
}

/** Open the folder `path` as a project in the editor. Returns false when no editor URL is available. */
export function openLocalFolderWith(
  path: string,
  preferences: LocalFilePreferences,
  navigate: (url: string) => void,
): boolean {
  const url = buildEditorFolderUrl(preferences.openFilesWith, path, preferences.customEditorTemplate);
  if (!url) return false;
  navigate(url);
  return true;
}
