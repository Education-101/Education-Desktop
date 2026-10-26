import { ipcRenderer } from 'electron';
import type { ApiRequest } from '../apiProxy';

type Options = Pick<ApiRequest, 'query' | 'body'>;

/** Calls the Education server through the main process (see apiProxy.ts). */
const request = (method: ApiRequest['method'], path: string, options: Options = {}) =>
  ipcRenderer.invoke('api:request', { method, path, ...options });

export const http = {
  get: (path: string, query?: ApiRequest['query']) => request('GET', path, { query }),
  post: (path: string, body?: unknown) => request('POST', path, { body }),
  put: (path: string, body?: unknown) => request('PUT', path, { body }),
  patch: (path: string, body?: unknown) => request('PATCH', path, { body }),
  delete: (path: string) => request('DELETE', path),
};
