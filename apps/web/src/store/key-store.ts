export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ByokProvider = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter' | 'ollama' | 'custom';

const KEY_PREFIX = 'agentcraft:byok:';
const ALL_PROVIDERS: ByokProvider[] = [
  'openai',
  'anthropic',
  'gemini',
  'deepseek',
  'openrouter',
  'ollama',
  'custom',
];

export interface ByokKeyStore {
  saveKey(provider: ByokProvider, apiKey: string, persistToLocalStorage?: boolean): void;
  getKey(provider: ByokProvider): string | null;
  removeKey(provider: ByokProvider): void;
  clearAll(): void;
}

export function createByokKeyStore(
  sessionStore?: StorageLike,
  localStore?: StorageLike
): ByokKeyStore {
  const getSession = (): StorageLike | null => {
    if (sessionStore) return sessionStore;
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  };
  const getLocal = (): StorageLike | null => {
    if (localStore) return localStore;
    return typeof window !== 'undefined' ? window.localStorage : null;
  };

  return {
    saveKey(provider, apiKey, persistToLocalStorage = false) {
      const k = `${KEY_PREFIX}${provider}`;
      const trimmed = apiKey.trim();
      const sess = getSession();
      const loc = getLocal();

      if (!trimmed) {
        sess?.removeItem(k);
        loc?.removeItem(k);
        return;
      }

      if (persistToLocalStorage) {
        loc?.setItem(k, trimmed);
        sess?.removeItem(k);
      } else {
        sess?.setItem(k, trimmed);
        loc?.removeItem(k);
      }
    },

    getKey(provider) {
      const k = `${KEY_PREFIX}${provider}`;
      return getSession()?.getItem(k) ?? getLocal()?.getItem(k) ?? null;
    },

    removeKey(provider) {
      const k = `${KEY_PREFIX}${provider}`;
      getSession()?.removeItem(k);
      getLocal()?.removeItem(k);
    },

    clearAll() {
      for (const p of ALL_PROVIDERS) {
        const k = `${KEY_PREFIX}${p}`;
        getSession()?.removeItem(k);
        getLocal()?.removeItem(k);
      }
    },
  };
}

export const byokKeyStore = createByokKeyStore();
