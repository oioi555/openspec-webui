/**
 * Everything the app asks of the place it runs in: the local server, the
 * address bar, and local files. The demo build replaces this module (see
 * `frontend/src/demo/platform.ts`), so nothing else may reach for them.
 */

import type { Component } from 'svelte';

/** The part of `WebSocket` the live connection uses. */
export type LiveSocket = Pick<
  WebSocket,
  'readyState' | 'send' | 'close' | 'onopen' | 'onmessage' | 'onclose' | 'onerror'
>;

/** Shown above the app; only the demo has one. */
export const TopBar: Component | null = null;

/** Send a request to the server. `path` starts after `/api`. */
export function request(path: string, init: RequestInit): Promise<Response> {
  return fetch(`/api${path}`, init);
}

export function openLiveSocket(): LiveSocket {
  return new WebSocket(`ws://${window.location.host}/ws`);
}

/** Hand a URL such as `vscode://file/…` to the editor that registered it. */
export function openEditorUrl(url: string): void {
  window.location.href = url;
}

/** Address of a file in `frontend/public`. */
export function assetUrl(file: string): string {
  return `/${file}`;
}

/** The path of the open tab in the address bar. */
export function readAddressPath(): string {
  return window.location.pathname;
}

export function writeAddressPath(path: string, method: 'pushState' | 'replaceState'): void {
  window.history[method]({}, '', path);
}
