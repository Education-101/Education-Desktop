import { app, ipcMain } from 'electron';
import type { TokenStore } from './tokenStore';

/** The online server, used by the installed app. */
export const ONLINE_API_URL = 'https://education.ghannemhazem.com';

/**
 * Where the Education server listens: API_URL when set, else the online
 * server in the installed app and the local one (npm run dev) while developing.
 */
export const API_URL = process.env.API_URL ?? (app.isPackaged ? ONLINE_API_URL : 'http://127.0.0.1:4000');

export type ApiRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  /** en / fr / ar: the server answers in this language */
  lang?: string;
};

const LANGS = new Set(['en', 'fr', 'ar']);
/** This process's own messages, in the page's language. */
const MESSAGES: Record<string, { unreachable: string; serverError: string; invalid: string }> = {
  en: { unreachable: 'Cannot reach the server at {url}. Is it running?', serverError: 'Server error ({status})', invalid: 'Invalid API request' },
  fr: { unreachable: 'Impossible de joindre le serveur à {url}. Est-il démarré ?', serverError: 'Erreur du serveur ({status})', invalid: 'Requête invalide' },
  ar: { unreachable: 'تعذّر الاتصال بالخادم على {url}. هل هو قيد التشغيل؟', serverError: 'خطأ في الخادم ({status})', invalid: 'طلب غير صالح' },
};

type ApiResponse = { success: boolean; error?: string; data?: unknown };

// Only plain relative paths like /schools/3/teachers — never `//host` or a full URL
const SAFE_PATH = /^\/[A-Za-z0-9\-_/]*$/;
const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
// Responses to these carry a fresh login token
const SIGN_IN_PATHS = new Set(['/auth/login', '/auth/setup']);

/**
 * The renderer never talks to the network or sees the login token: it asks the
 * main process, which adds the token, forwards to the server and always
 * resolves to `{ success, ... }`.
 */
export const registerApiProxy = ({
  tokens,
  onSignedOut,
}: {
  tokens: TokenStore;
  /** Called when the server rejects the saved token (expired, revoked, deactivated). */
  onSignedOut: () => void;
}) => {
  ipcMain.handle('api:request', async (_event, req: ApiRequest) => {
    const lang = LANGS.has(req?.lang ?? '') ? (req.lang as string) : 'en';
    const say = MESSAGES[lang];
    if (!METHODS.has(req?.method) || !SAFE_PATH.test(req?.path ?? '')) {
      return { success: false, error: say.invalid };
    }

    const url = new URL(req.path, API_URL);
    for (const [key, value] of Object.entries(req.query ?? {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }

    const token = tokens.load();
    const headers: Record<string, string> = { 'accept-language': lang };
    if (token) headers.authorization = `Bearer ${token}`;
    if (req.body !== undefined) headers['content-type'] = 'application/json';

    let res: Response;
    try {
      res = await fetch(url, {
        method: req.method,
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return {
        success: false,
        error: say.unreachable.replace('{url}', API_URL),
      };
    }

    let json: ApiResponse;
    try {
      json = await res.json();
    } catch {
      return { success: false, error: say.serverError.replace('{status}', String(res.status)) };
    }

    if (req.path === '/auth/logout') {
      tokens.clear();
    } else if (SIGN_IN_PATHS.has(req.path) && json.success) {
      const data = json.data as { token: string; user: unknown };
      tokens.save(data.token);
      json = { ...json, data: { user: data.user } }; // token stays in this process
    } else if (res.status === 401 && token) {
      tokens.clear();
      onSignedOut();
    }
    return json;
  });
};
