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

export interface ByokProfile {
  provider: ByokProvider;
  model: string;
}

const PROFILE_KEY = 'agentcraft:byok:profile';

export interface ByokKeyStore {
  saveKey(provider: ByokProvider, apiKey: string, persistToLocalStorage?: boolean): void;
  getKey(provider: ByokProvider): string | null;
  isPersistedLocally(provider: ByokProvider): boolean;
  removeKey(provider: ByokProvider): void;
  saveProfile(profile: ByokProfile, persistToLocalStorage?: boolean): void;
  getProfile(): ByokProfile | null;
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

function safeGet(store: StorageLike | null, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(store: StorageLike | null, key: string, value: string): void {
  if (!store) return;
  try {
    store.setItem(key, value);
  } catch {
    // ignore quota / privacy-mode storage errors
  }
}

function safeRemove(store: StorageLike | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // ignore privacy-mode storage errors
  }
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
        safeRemove(sess, k);
        safeRemove(loc, k);
        return;
      }

      if (persistToLocalStorage) {
        safeSet(loc, k, trimmed);
        safeRemove(sess, k);
      } else {
        safeSet(sess, k, trimmed);
        safeRemove(loc, k);
      }
    },

    getKey(provider) {
      const k = `${KEY_PREFIX}${provider}`;
      return safeGet(getSession(), k) ?? safeGet(getLocal(), k) ?? null;
    },

    isPersistedLocally(provider) {
      const k = `${KEY_PREFIX}${provider}`;
      return Boolean(safeGet(getLocal(), k));
    },

    removeKey(provider) {
      const k = `${KEY_PREFIX}${provider}`;
      safeRemove(getSession(), k);
      safeRemove(getLocal(), k);
    },

    saveProfile(profile, persistToLocalStorage = false) {
      const serialized = JSON.stringify({ provider: profile.provider, model: profile.model.trim() });
      const sess = getSession();
      const loc = getLocal();
      if (persistToLocalStorage) {
        safeSet(loc, PROFILE_KEY, serialized);
        safeRemove(sess, PROFILE_KEY);
      } else {
        safeSet(sess, PROFILE_KEY, serialized);
        safeRemove(loc, PROFILE_KEY);
      }
    },

    getProfile() {
      const raw = safeGet(getSession(), PROFILE_KEY) ?? safeGet(getLocal(), PROFILE_KEY);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as Partial<ByokProfile>;
        if (
          parsed.provider &&
          ALL_PROVIDERS.includes(parsed.provider) &&
          typeof parsed.model === 'string' &&
          parsed.model.trim()
        ) {
          return { provider: parsed.provider, model: parsed.model.trim() };
        }
      } catch {
        // ignore malformed profile
      }
      return null;
    },

    clearAll() {
      for (const p of ALL_PROVIDERS) {
        const k = `${KEY_PREFIX}${p}`;
        safeRemove(getSession(), k);
        safeRemove(getLocal(), k);
      }
      safeRemove(getSession(), PROFILE_KEY);
      safeRemove(getLocal(), PROFILE_KEY);
    },
  };
}

export const byokKeyStore = createByokKeyStore();
