/** Stands in for `$lib/platform` in the demo build: recorded answers, no server, no local files. */

import { toast } from 'svelte-sonner';

import type * as platform from '$lib/platform';
import type { WSMessage } from '$lib/websocket';

import { answerRequest } from './answers';
import recording from './recording.json';
import { demoTexts } from './texts';

export { default as TopBar } from './DemoBar.svelte';

/** Relative to the page, whose address never changes in the demo. */
const BASE_URL = import.meta.env.BASE_URL;

function fetchRecording(name: string): Promise<Response> {
  return fetch(`${BASE_URL}${recording.folder}/${name.split('/').map(encodeURIComponent).join('/')}.json`);
}

function sayNotAvailable(): string {
  const message = demoTexts().notAvailable;
  toast.info(message, { id: 'demo-not-available' });
  return message;
}

export const request: typeof platform.request = async (path, init) => {
  const answer = await answerRequest(path, init, fetchRecording);
  return answer ?? Response.json({ error: sayNotAvailable() }, { status: 501 });
};

/** Answers the project binding like the server does, then stays quiet: nothing changes in the demo. */
export const openLiveSocket: typeof platform.openLiveSocket = () => {
  const events = (socket: platform.LiveSocket) => socket as WebSocket;
  let readyState: number = WebSocket.CONNECTING;

  const receive = (message: WSMessage) => {
    setTimeout(() => {
      if (readyState === WebSocket.OPEN) {
        socket.onmessage?.call(events(socket), new MessageEvent('message', { data: JSON.stringify(message) }));
      }
    });
  };

  const socket: platform.LiveSocket = {
    get readyState() {
      return readyState as WebSocket['readyState'];
    },
    onopen: null,
    onmessage: null,
    onclose: null,
    onerror: null,
    send(data) {
      const message = JSON.parse(String(data)) as WSMessage;
      if (message.type === 'project:bind') {
        receive({ type: 'project:bound', activeProjectId: message.projectId, data: null });
      }
    },
    close() {
      readyState = WebSocket.CLOSED;
    },
  };

  setTimeout(() => {
    readyState = WebSocket.OPEN;
    socket.onopen?.call(events(socket), new Event('open'));
    receive({ type: 'connection:init', activeProjectId: recording.projectId });
  });
  return socket;
};

export const openEditorUrl: typeof platform.openEditorUrl = () => {
  sayNotAvailable();
};

export const assetUrl: typeof platform.assetUrl = (file) => `${BASE_URL}${file}`;

/** The address stays as it is: a static host would answer a tab's path with "not found". */
export const readAddressPath: typeof platform.readAddressPath = () => '/';

export const writeAddressPath: typeof platform.writeAddressPath = () => {};
