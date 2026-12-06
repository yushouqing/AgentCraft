import {
  fromAnthropicJsonResponse,
  toAnthropicRequest,
  transformAnthropicSseToOpenAi,
} from './anthropic-adapter';
import {
  MAX_PROXY_PAYLOAD_BYTES,
  redactSensitive,
  resolveUpstreamTarget,
  type ProxyEnv,
} from './policy';
import { createRateLimiter, type RateLimiter } from './rate-limit';

export interface ProxyHandlerDeps extends ProxyEnv {
  fetchImpl?: typeof fetch;
  rateLimiter?: RateLimiter;
  timeoutMs?: number;
}

const defaultRateLimiter = createRateLimiter({
  upstashUrl: process.env.UPSTASH_REDIS_REST_URL,
  upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN,
  maxRequests: 30,
  windowMs: 60_000,
});

async function readBodyWithByteLimit(req: Request, maxBytes: number): Promise<{ ok: true; text: string } | { ok: false }> {
  const declared = Number(req.headers.get('content-length') || '0');
  if (declared > maxBytes) return { ok: false };

  if (!req.body) {
    const text = await req.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) return { ok: false };
    return { ok: true, text };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false };
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return { ok: true, text: new TextDecoder('utf-8').decode(merged) };
}

export async function handleProxyRequest(
  req: Request,
  deps?: Partial<ProxyHandlerDeps>
): Promise<Response> {
  const deployMode: 'public' | 'local' =
    deps?.deployMode ?? (process.env.DEPLOY_MODE === 'local' ? 'local' : 'public');
  const allowLocalLlm = deps?.allowLocalLlm ?? process.env.ALLOW_LOCAL_LLM === 'true';
  const fetchImpl = deps?.fetchImpl ?? fetch;
  const rateLimiter = deps?.rateLimiter ?? defaultRateLimiter;
  const timeoutMs = deps?.timeoutMs ?? 60_000;

  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  const rate = await rateLimiter.check(clientIp);
  if (!rate.allowed) {
    return Response.json(
      { error: 'Rate limit exceeded. Please retry shortly.' },
      { status: 429, headers: { 'retry-after': String(Math.ceil(rate.resetMs / 1000)) } }
    );
  }

  const provider = req.headers.get('x-llm-provider') || '';
  const baseUrl = req.headers.get('x-llm-base-url') || undefined;
  const apiKey = req.headers.get('x-llm-api-key') || '';

  const target = resolveUpstreamTarget({ provider, baseUrl }, { deployMode, allowLocalLlm });
  if (!target.ok) {
    return Response.json({ error: redactSensitive(target.reason) }, { status: target.status });
  }

  if (target.provider !== 'ollama' && !apiKey.trim()) {
    return Response.json({ error: 'Missing API key header.' }, { status: 401 });
  }

  const bodyRead = await readBodyWithByteLimit(req, MAX_PROXY_PAYLOAD_BYTES);
  if (!bodyRead.ok) {
    return Response.json({ error: 'Request payload exceeds 2MB limit.' }, { status: 413 });
  }

  let parsedBody: Record<string, unknown>;
  try {
    const raw: unknown = JSON.parse(bodyRead.text);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return Response.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
    }
    parsedBody = raw as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const isAnthropic = target.provider === 'anthropic';
  const outboundBody = isAnthropic ? toAnthropicRequest(parsedBody) : parsedBody;
  const outboundHeaders: Record<string, string> = {
    'content-type': 'application/json',
  };

  if (isAnthropic) {
    outboundHeaders['x-api-key'] = apiKey;
    outboundHeaders['anthropic-version'] = '2023-06-01';
  } else if (apiKey.trim()) {
    outboundHeaders['Authorization'] = `Bearer ${apiKey}`;
  }

  try {
    const upstream = await fetchImpl(target.url, {
      method: 'POST',
      headers: outboundHeaders,
      body: JSON.stringify(outboundBody),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!upstream.ok) {
      const errText = redactSensitive((await upstream.text()).slice(0, 600), apiKey);
      return Response.json({ error: errText || 'Upstream LLM error.' }, { status: upstream.status });
    }

    const isStream = Boolean(parsedBody.stream);
    if (isAnthropic && isStream && upstream.body) {
      return new Response(transformAnthropicSseToOpenAi(upstream.body), {
        status: 200,
        headers: {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }

    if (isAnthropic && !isStream) {
      const json = (await upstream.json()) as Record<string, unknown>;
      return Response.json(fromAnthropicJsonResponse(json), {
        status: 200,
        headers: { 'cache-control': 'no-store' },
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'application/json',
        'cache-control': 'no-store',
      },
    });
  } catch (err) {
    const msg = redactSensitive(err instanceof Error ? err.message : 'Upstream request failed', apiKey);
    return Response.json({ error: msg }, { status: 502 });
  }
}
