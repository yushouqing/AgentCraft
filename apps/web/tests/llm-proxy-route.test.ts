import { describe, expect, it, vi } from 'vitest';
import { handleProxyRequest } from '../src/lib/proxy/handler';

describe('handleProxyRequest', () => {
  it('rejects spoofed public custom baseUrl with 403 without calling fetch and without echoing key', async () => {
    const fetchSpy = vi.fn();
    const res403 = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: {
          'x-llm-provider': 'custom',
          'x-llm-base-url': 'https://evil.com/v1',
          'x-llm-api-key': 'sk-secret-99999',
        },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [] }),
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(res403.status).toBe(403);
    expect(await res403.text()).not.toContain('sk-secret-99999');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects oversized payload (>2MB) with 413 even without Content-Length header', async () => {
    const fetchSpy = vi.fn();
    const bigBody = 'a'.repeat(2 * 1024 * 1024 + 10);
    const res413 = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: {
          'x-llm-provider': 'openai',
          'x-llm-api-key': 'sk-secret-99999',
        },
        body: bigBody,
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(res413.status).toBe(413);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards valid OpenAI request with Bearer token and returns upstream JSON cleanly', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'chatcmpl-1', choices: [{ message: { role: 'assistant', content: 'hi' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    const res = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: {
          'x-llm-provider': 'openai',
          'x-llm-api-key': 'sk-live-abc',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'hi' }], stream: false }),
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [targetUrl, init] = fetchSpy.mock.calls[0];
    expect(targetUrl).toBe('https://api.openai.com/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-live-abc');
  });

  it('returns 400 on non-object JSON bodies ("null", "[]") and scrubs verbatim BYOK key from upstream errors', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response('Invalid key custom-token-778899 rejected by upstream', { status: 401 })
    );

    for (const invalidBody of ['null', '[]', '"hello"']) {
      const res = await handleProxyRequest(
        new Request('https://agentcraft.dev/api/llm-proxy', {
          method: 'POST',
          headers: { 'x-llm-provider': 'anthropic', 'x-llm-api-key': 'custom-token-778899' },
          body: invalidBody,
        }),
        { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
      );
      expect(res.status).toBe(400);
    }
    expect(fetchSpy).not.toHaveBeenCalled();

    const errRes = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: { 'x-llm-provider': 'gemini', 'x-llm-api-key': 'custom-token-778899' },
        body: JSON.stringify({ model: 'gemini-2.5-flash', messages: [{ role: 'user', content: 'hi' }] }),
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(errRes.status).toBe(401);
    expect(await errRes.text()).not.toContain('custom-token-778899');
  });
});
