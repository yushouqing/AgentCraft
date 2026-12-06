import { describe, expect, it } from 'vitest';
import { MAX_PROXY_PAYLOAD_BYTES, redactSensitive, resolveUpstreamTarget } from '../src/lib/proxy/policy';

describe('resolveUpstreamTarget', () => {
  const publicEnv = { deployMode: 'public' as const, allowLocalLlm: false };

  it('allows hardcoded official public providers', () => {
    expect(resolveUpstreamTarget({ provider: 'openai' }, publicEnv)).toEqual({
      ok: true,
      provider: 'openai',
      url: 'https://api.openai.com/v1/chat/completions',
    });
    expect(resolveUpstreamTarget({ provider: 'anthropic' }, publicEnv)).toEqual({
      ok: true,
      provider: 'anthropic',
      url: 'https://api.anthropic.com/v1/messages',
    });
    expect(resolveUpstreamTarget({ provider: 'gemini' }, publicEnv)).toEqual({
      ok: true,
      provider: 'gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    });
    expect(resolveUpstreamTarget({ provider: 'deepseek' }, publicEnv)).toEqual({
      ok: true,
      provider: 'deepseek',
      url: 'https://api.deepseek.com/chat/completions',
    });
    expect(resolveUpstreamTarget({ provider: 'openrouter' }, publicEnv)).toEqual({
      ok: true,
      provider: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
    });
  });

  it('rejects custom baseUrl, ollama, spoofed host, TLS downgrade, and IP literals in public mode', () => {
    const attacks = [
      { provider: 'custom', baseUrl: 'https://api.openai.com.evil.com/v1/chat/completions' },
      { provider: 'custom', baseUrl: 'http://api.openai.com/v1/chat/completions' },
      { provider: 'custom', baseUrl: 'https://user@127.0.0.1/v1/chat/completions' },
      { provider: 'custom', baseUrl: 'http://169.254.169.254/latest/meta-data' },
      { provider: 'ollama', baseUrl: 'http://localhost:11434/v1/chat/completions' },
      { provider: 'openai', baseUrl: 'https://evil.example/v1/chat/completions' },
    ];
    for (const attack of attacks) {
      const res = resolveUpstreamTarget(attack, publicEnv);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.status).toBe(403);
    }
  });

  it('allows localhost ollama and custom endpoint only when DEPLOY_MODE=local AND ALLOW_LOCAL_LLM=true', () => {
    const denied = resolveUpstreamTarget({ provider: 'ollama' }, { deployMode: 'local', allowLocalLlm: false });
    expect(denied.ok).toBe(false);
    const allowed = resolveUpstreamTarget({ provider: 'ollama' }, { deployMode: 'local', allowLocalLlm: true });
    expect(allowed).toEqual({
      ok: true,
      provider: 'ollama',
      url: 'http://localhost:11434/v1/chat/completions',
    });
    const customAllowed = resolveUpstreamTarget(
      { provider: 'custom', baseUrl: 'https://my-gateway.internal/v1/chat/completions' },
      { deployMode: 'local', allowLocalLlm: true }
    );
    expect(customAllowed).toEqual({
      ok: true,
      provider: 'custom',
      url: 'https://my-gateway.internal/v1/chat/completions',
    });
  });

  it('pins 2MB payload limit and redacts OpenAI, Anthropic, and Gemini API keys from error messages', () => {
    expect(MAX_PROXY_PAYLOAD_BYTES).toBe(2 * 1024 * 1024);
    const sanitized = redactSensitive(
      'Failed Bearer sk-proj-secret123456 x-api-key=ant-xyz999 key=AIzaSyDummyGeminiKey1234567890'
    );
    expect(sanitized).not.toContain('sk-proj-secret123456');
    expect(sanitized).not.toContain('ant-xyz999');
    expect(sanitized).not.toContain('AIzaSyDummyGeminiKey1234567890');
  });
});
