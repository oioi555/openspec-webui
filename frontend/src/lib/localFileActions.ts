/** `localFiles.ts` bound to the app's preferences, browser navigation, and clipboard. */

import { uiPreferencesStore } from './state/uiPreferences.svelte.ts';
import { copyToClipboard } from './utils';
import { t } from './i18n';
import * as m from './paraglide/messages.js';
import { localFileAction, openLocalFileWith, type LocalFileAction } from './localFiles';

/** Open a local file in the configured editor, or copy its path. */
export function openLocalFile(path: string, line: number | null = null): LocalFileAction {
  return openLocalFileWith(path, line, uiPreferencesStore, {
    navigate: (url) => {
      window.location.href = url;
    },
    copyPath: (target) => {
      void copyToClipboard(target, t(m.markdown_link_path_label));
    },
  });
}

/** Label for an "open this file" action under the current preference. */
export function openLocalFileLabel(): string {
  return localFileAction(uiPreferencesStore) === 'editor' ? t(m.open_in_editor) : t(m.settings_open_files_copy);
}
