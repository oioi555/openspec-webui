import { tabStore } from './state/tabs.svelte.ts';

/** Viewer state a Change tab reads to show one capability's spec delta. */
export interface FocusDeltaRequest {
  capability: string;
  requestKey: number;
}

/** Open (or focus) a change tab with the given capability's delta in view. */
export function openChangeAtDelta(changeName: string, capability: string) {
  const tabId = `change:${changeName}`;
  const current = tabStore.getViewerState<Record<string, unknown>>(tabId) ?? {};
  const focusDelta: FocusDeltaRequest = { capability, requestKey: Date.now() };
  tabStore.setViewerState(tabId, { ...current, focusDelta });
  tabStore.open(`/changes/${encodeURIComponent(changeName)}`);
}

/** Open (or focus) a capability's Spec tab. */
export function openSpecTab(capability: string) {
  tabStore.open(`/specs/${encodeURIComponent(capability)}`);
}
