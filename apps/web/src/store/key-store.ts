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

function asValidStorage(candidate: unknown): StorageLike | null {
  if (
    candidate &&
    typeof candidate === 'object' &&
    typeof (candidate as StorageLike).getItem === 'function' &&
    typeof (candidate as StorageLike).setItem === 'function' &&
    typeof (candidate as StorageLike).removeItem === 'function'
  ) {
    return candidate as StorageLike;
  }
  return null;
}

export function createByokKeyStore(
  sessionStore?: StorageLike,
  localStore?: StorageLike
): ByokKeyStore {
  const getSession = (): StorageLike | null => {
    if (sessionStore) return asValidStorage(sessionStore);
    try {
      return typeof window !== 'undefined' ? asValidStorage(window.sessionStorage) : null;
    } catch {
      return null;
    }
  };
  const getLocal = (): StorageLike | null => {
    if (localStore) return asValidStorage(localStore);
    try {
      return typeof window !== 'undefined' ? asValidStorage(window.localStorage) : null;
    } catch {
      return null;
    }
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
