/**
 * Answers the app's requests without a server, from the files that
 * `scripts/build-demo.mjs` recorded. Free of DOM and store imports so it can be
 * unit tested; `platform.ts` binds it to the page.
 */

import { searchOpenSpec, type SearchableData } from '../../../src/parser/search.ts';
import recording from './recording.json' with { type: 'json' };

/** Fetch a recorded file; the name has no folder and no extension. */
export type FetchRecording = (name: string) => Promise<Response>;

/** Requests that need the local server or local files. */
const UNAVAILABLE = [/^GET \/fs\/browse$/, /^POST \/projects$/, /^DELETE \/projects\/[^/]+$/, /^POST \/projects\/[^/]+\/activate$/];

async function readRecording<T>(fetchRecording: FetchRecording, name: string): Promise<T> {
  const response = await fetchRecording(name);
  if (!response.ok) throw new Error(`The demo data could not be loaded (${response.status})`);
  return response.json() as Promise<T>;
}

/** Answer a request, or `null` when the demo cannot do what it asks for. */
export async function answerRequest(
  path: string,
  init: RequestInit,
  fetchRecording: FetchRecording,
): Promise<Response | null> {
  const [route, query] = path.split('?', 2);
  const method = init.method ?? 'GET';
  const request = `${method} ${route}`;

  if (UNAVAILABLE.some((pattern) => pattern.test(request))) {
    return null;
  }

  if (method === 'GET' && recording.requests.includes(route)) {
    return fetchRecording(route.slice(1));
  }

  const item = /^GET \/(specs|changes)\/([^/]+)$/.exec(request);
  if (item) {
    return fetchRecording(`${item[1]}/${decodeURIComponent(item[2])}`);
  }

  switch (request) {
    case 'GET /search': {
      const text = new URLSearchParams(query).get('q') ?? '';
      // The server answers short queries with nothing, too.
      if (text.length < 2) return Response.json({ results: [] });
      return Response.json({ results: searchOpenSpec(await readRecording<SearchableData>(fetchRecording, 'search'), text) });
    }
    case 'POST /validate': {
      const result = await readRecording<object>(fetchRecording, 'validate');
      return Response.json({ ...result, runAt: new Date().toISOString() });
    }
    case 'POST /version-status/refresh':
      return fetchRecording('version-status');
    case 'POST /project-version-status/refresh':
      return fetchRecording('project-version-status');
    // No server can look the files up; the app then treats links as unchecked.
    case 'POST /path-status':
      return Response.json({ statuses: {} });
    default:
      throw new Error(`The demo has no answer for ${request}`);
  }
}
