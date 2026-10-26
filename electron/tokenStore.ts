import { app, safeStorage } from 'electron';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export type TokenStore = {
  load(): string | null;
  save(token: string): void;
  clear(): void;
};

/**
 * Keeps the login token encrypted with the OS keychain (DPAPI / Keychain /
 * libsecret) so the user stays signed in across restarts. Where encryption
 * isn't available the token is kept in memory only.
 */
export const keychainTokenStore = (): TokenStore => {
  const file = () => path.join(app.getPath('userData'), 'session.bin');
  let memory: string | null = null;

  return {
    load() {
      if (memory) return memory;
      if (!safeStorage.isEncryptionAvailable()) return null;
      try {
        memory = safeStorage.decryptString(readFileSync(file()));
      } catch {
        memory = null; // no saved session, or it can't be decrypted
      }
      return memory;
    },
    save(token) {
      memory = token;
      if (safeStorage.isEncryptionAvailable()) {
        writeFileSync(file(), safeStorage.encryptString(token), { mode: 0o600 });
      }
    },
    clear() {
      memory = null;
      rmSync(file(), { force: true });
    },
  };
};

export const memoryTokenStore = (): TokenStore => {
  let token: string | null = null;
  return {
    load: () => token,
    save: (t) => (token = t),
    clear: () => (token = null),
  };
};
