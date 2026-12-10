import { getProjectSummaries } from '$lib/api';
import type { ProjectProgressSummary } from '$lib/types/api';
import { wsClient } from '$lib/websocket';

import {
  indexProjectSummaries,
  normalizeProjectSummaries,
  projectSummaryMessageAction,
} from './projectSummariesCore';

/** Live progress of every registered project, kept current by server pushes. */
function createProjectSummariesStore() {
  let summaries = $state<ProjectProgressSummary[]>([]);
  let loaded = $state(false);
  const byId = $derived(indexProjectSummaries(summaries));

  let initialized = false;
  let request = 0;
  let unsubscribe: (() => void) | null = null;

  function replace(next: ProjectProgressSummary[]) {
    // A push supersedes any fetch still in flight.
    request += 1;
    summaries = next;
    loaded = true;
  }

  async function refresh() {
    const current = ++request;
    try {
      const response = await getProjectSummaries();
      if (current === request) {
        summaries = normalizeProjectSummaries(response.summaries);
        loaded = true;
      }
    } catch {
      // Keep the last known list; the next push or reconnect refreshes it.
    }
  }

  return {
    get summaries() {
      return summaries;
    },

    get loaded() {
      return loaded;
    },

    summaryFor(projectId: string | null | undefined): ProjectProgressSummary | null {
      return projectId ? byId.get(projectId) ?? null : null;
    },

    initialize() {
      if (initialized || typeof window === 'undefined') {
        return;
      }

      initialized = true;
      void refresh();
      unsubscribe = wsClient.subscribe((message) => {
        const action = projectSummaryMessageAction(message);
        if (action.kind === 'replace') {
          replace(action.summaries);
        } else if (action.kind === 'refetch') {
          void refresh();
        }
      });
    },

    destroy() {
      unsubscribe?.();
      unsubscribe = null;
      initialized = false;
    },

    refresh,
  };
}

export const projectSummariesStore = createProjectSummariesStore();
