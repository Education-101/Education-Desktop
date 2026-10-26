import { ipcMain } from 'electron';

/** Where the Education server listens. Set API_URL in .env to change it. */
export const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export type ApiRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
};

// Only plain relative paths like /schools/3/teachers — never `//host` or a full URL
const SAFE_PATH = /^\/[A-Za-z0-9\-_/]*$/;
const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * The renderer never talks to the network itself: it asks the main process,
 * which forwards to the server and always resolves to `{ success, ... }`.
 */
export const registerApiProxy = () => {
  ipcMain.handle('api:request', async (_event, req: ApiRequest) => {
    if (!METHODS.has(req?.method) || !SAFE_PATH.test(req?.path ?? '')) {
      return { success: false, error: 'Invalid API request' };
    }

    const url = new URL(req.path, API_URL);
    for (const [key, value] of Object.entries(req.query ?? {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }

    let res: Response;
    try {
      res = await fetch(url, {
        method: req.method,
        headers: req.body === undefined ? {} : { 'content-type': 'application/json' },
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return {
        success: false,
        error: `Cannot reach the server at ${API_URL}. Is it running?`,
      };
    }

    try {
      return await res.json();
    } catch {
      return { success: false, error: `Server error (${res.status})` };
    }
  });
};
