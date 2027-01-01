import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';

import * as platform from './platform';

function stubWindow(t: TestContext) {
  const calls: unknown[][] = [];
  const location = { host: '127.0.0.1:3001', pathname: '/specs/search', href: 'http://127.0.0.1:3001/specs/search' };
  const history = {
    pushState: (...args: unknown[]) => calls.push(['push', ...args]),
    replaceState: (...args: unknown[]) => calls.push(['replace', ...args]),
  };
  const before = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { value: { location, history }, configurable: true });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'window', before);
    else Reflect.deleteProperty(globalThis, 'window');
  });
  return { calls, location };
}

test('the installed app talks to its own server and has no bar', async (t) => {
  stubWindow(t);
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const sockets: string[] = [];
  const RealWebSocket = globalThis.WebSocket;
  globalThis.WebSocket = class {
    constructor(url: string) {
      sockets.push(url);
    }
  } as unknown as typeof WebSocket;
  t.after(() => {
    globalThis.WebSocket = RealWebSocket;
  });

  await platform.request('/specs', { method: 'GET' });
  platform.openLiveSocket();

  assert.deepEqual(fetchMock.mock.calls[0].arguments, ['/api/specs', { method: 'GET' }]);
  assert.deepEqual(sockets, ['ws://127.0.0.1:3001/ws']);
  assert.equal(platform.assetUrl('app-icon.svg'), '/app-icon.svg');
  assert.equal(platform.TopBar, null);
});

test('the installed app keeps the open tab in the address and opens editor URLs', (t) => {
  const { calls, location } = stubWindow(t);

  assert.equal(platform.readAddressPath(), '/specs/search');
  platform.writeAddressPath('/timeline', 'pushState');
  platform.writeAddressPath('/', 'replaceState');
  assert.deepEqual(calls, [['push', {}, '', '/timeline'], ['replace', {}, '', '/']]);

  platform.openEditorUrl('vscode://file/home/you/a.md:1');
  assert.equal(location.href, 'vscode://file/home/you/a.md:1');
});

test('nothing else reaches for the server, the address, or the editor', async () => {
  const root = new URL('../', import.meta.url);
  const reaches = /\bfetch\(|new WebSocket\(|window\.location|\blocation\.(?:href|pathname)|window\.history|import\.meta\.env|(?:src|href)="\/(?!\/)/;
  const found: string[] = [];
  for (const file of await readdir(root, { recursive: true })) {
    const path = file.replaceAll('\\', '/');
    if (!/\.(svelte|ts)$/.test(path) || /\.test\.ts$|^lib\/paraglide\/|^demo\/|^lib\/platform\.ts$/.test(path)) continue;
    if (reaches.test(await readFile(new URL(path, root), 'utf8'))) found.push(path);
  }
  assert.deepEqual(found, [], 'route this through platform.ts, or the demo breaks');
});
