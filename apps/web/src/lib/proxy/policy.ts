export type PublicProvider = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter';

export interface ProxyEnv {
  deployMode: 'public' | 'local';
  allowLocalLlm: boolean;
}

export const ALLOWED_PUBLIC_PROVIDERS: Record<PublicProvider, string> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  anthropic: 'https://api.anthropic.com/v1/messages',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  deepseek: 'https://api.deepseek.com/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

export const MAX_PROXY_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export type UpstreamResolution =
  | { ok: true; url: string; provider: string }
  | { ok: false; status: 400 | 403; reason: string };

function isPublicProvider(value: string): value is PublicProvider {
  return Object.prototype.hasOwnProperty.call(ALLOWED_PUBLIC_PROVIDERS, value);
}

export function resolveUpstreamTarget(
  input: { provider: string; baseUrl?: string },
  env: ProxyEnv
): UpstreamResolution {
  const provider = (input.provider || '').trim().toLowerCase();
  const rawBaseUrl = input.baseUrl?.trim();

  if (isPublicProvider(provider)) {
    const officialUrl = ALLOWED_PUBLIC_PROVIDERS[provider];
    if (rawBaseUrl && rawBaseUrl !== officialUrl) {
      if (env.deployMode !== 'local' || !env.allowLocalLlm) {
        return {
          ok: false,
          status: 403,
          reason: 'Custom baseUrl overrides are forbidden in public deployment mode.',
        };
      }
    }
    return { ok: true, provider, url: officialUrl };
  }

  // Local-only providers (ollama / custom) require BOTH deployMode=local AND allowLocalLlm=true
  if (env.deployMode !== 'local' || !env.allowLocalLlm) {
    return {
      ok: false,
      status: 403,
      reason: `Provider "${provider || 'unknown'}" is not allowed in public deployment mode.`,
    };
  }

  if (provider === 'ollama') {
    const target = rawBaseUrl || 'http://localhost:11434/v1/chat/completions';
    try {
      const parsed = new URL(target);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, status: 403, reason: 'Unsupported URL protocol.' };
      }
      if (parsed.username || parsed.password) {
        return { ok: false, status: 403, reason: 'URL credentials are forbidden.' };
      }
      return { ok: true, provider: 'ollama', url: parsed.toString() };
    } catch {
      return { ok: false, status: 400, reason: 'Invalid Ollama URL.' };
    }
  }

  if (provider === 'custom') {
    if (!rawBaseUrl) {
      return { ok: false, status: 400, reason: 'Custom provider requires baseUrl.' };
    }
    try {
      const parsed = new URL(rawBaseUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { ok: false, status: 403, reason: 'Unsupported URL protocol.' };
      }
      if (parsed.username || parsed.password) {
        return { ok: false, status: 403, reason: 'URL credentials are forbidden.' };
      }
      return { ok: true, provider: 'custom', url: parsed.toString() };
    } catch {
      return { ok: false, status: 400, reason: 'Invalid custom baseUrl.' };
    }
  }

  return { ok: false, status: 403, reason: `Unsupported provider "${provider}".` };
}

export function redactSensitive(text: string, exactSecret?: string): string {
  let out = text
    .replace(/(Bearer\s+)[A-Za-z0-9._\-]+/gi, '$1[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9._\-]{6,})\b/g, '[REDACTED]')
    .replace(/\b(AIza[A-Za-z0-9_\-]{10,})\b/g, '[REDACTED]')
    .replace(/(x-api-key\s*[:=]\s*)[A-Za-z0-9._\-]+/gi, '$1[REDACTED]');

  const trimmed = exactSecret?.trim();
  if (trimmed && trimmed.length >= 4) {
    out = out.split(trimmed).join('[REDACTED]');
  }
  return out;
}
