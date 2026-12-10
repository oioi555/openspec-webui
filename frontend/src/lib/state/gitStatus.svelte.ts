import { getGitStatus } from '$lib/api';
import type { GitStatusResponse } from '$lib/types/api';
import { wsClient } from '$lib/websocket';

import { createGitStatusController } from './gitStatusCore';

/** Git state of the project shown on the Dashboard. */
function createGitStatusStore() {
  let status = $state<GitStatusResponse | null>(null);

  const controller = createGitStatusController({
    fetchStatus: getGitStatus,
    isHidden: () => document.hidden,
    onChange: (next) => {
      status = next;
    },
    setTimer: (callback, ms) => setTimeout(callback, ms),
    clearTimer: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
  });

  let listening = false;

  return {
    /** Null until the first answer for the current project. */
    get status() {
      return status;
    },

    sync(projectId: string | null) {
      if (!listening) {
        // For the page's lifetime: a page opened in the background loads its
        // first state once it is shown.
        listening = true;
        document.addEventListener('visibilitychange', controller.visibilityChanged);
      }
      controller.sync(projectId);
    },

    watch(): () => void {
      const stop = controller.watch();
      const unsubscribe = wsClient.subscribe((message) => {
        if (message.type === 'data:refresh') {
          controller.reload();
        }
      });
      return () => {
        stop();
        unsubscribe();
      };
    },
  };
}

export const gitStatusStore = createGitStatusStore();
