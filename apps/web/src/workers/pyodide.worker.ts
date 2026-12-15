/// <reference lib="webworker" />

import type { AgentTraceEvent, LabRunRequest } from '@/lib/types/runner';

interface PyodideInstance {
  FS: {
    mkdirTree(path: string): void;
    writeFile(path: string, data: string): void;
  };
  globals: {
    set(key: string, value: unknown): void;
  };
  runPythonAsync(code: string): Promise<unknown>;
}

interface WorkerRunMessage {
  type: 'run';
  request: LabRunRequest;
}

const PYODIDE_CDN_MIRRORS = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://fastly.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://unpkg.com/pyodide@0.27.5/',
];

let pyodidePromise: Promise<PyodideInstance> | null = null;

function postEvent(event: AgentTraceEvent): void {
  self.postMessage({ type: 'event', event });
}

const MIRROR_TIMEOUT_MS = 10_000;

function ensureTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function loadPyodideWithFallback(): Promise<PyodideInstance> {
  const configuredUrl = process.env.NEXT_PUBLIC_PYODIDE_INDEX_URL;
  const envUrl = configuredUrl ? [ensureTrailingSlash(configuredUrl)] : [];
  const candidates = [...envUrl, ...PYODIDE_CDN_MIRRORS];
  let lastError: unknown = null;

  for (let i = 0; i < candidates.length; i += 1) {
    const indexURL = ensureTrailingSlash(candidates[i]);
    try {
      if (i > 0) {
        postEvent({
          eventId: `py-mirror-${Date.now()}-${i}`,
          timestampMs: Date.now(),
          kind: 'stdout',
          payload: { text: `[Runtime] 主镜像超时或不可达，正在自动切换备用镜像 (${i + 1}/${candidates.length})...` },
        });
      }
      const mod = (await withTimeout(
        import(/* webpackIgnore: true */ `${indexURL}pyodide.mjs`),
        MIRROR_TIMEOUT_MS,
        `import ${indexURL}`
      )) as {
        loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInstance>;
      };
      return await withTimeout(mod.loadPyodide({ indexURL }), MIRROR_TIMEOUT_MS, `loadPyodide ${indexURL}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Pyodide CDN mirrors failed to load.');
}

async function getPyodide(): Promise<PyodideInstance> {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async () => {
    postEvent({
      eventId: `py-init-${Date.now()}`,
      timestampMs: Date.now(),
      kind: 'stdout',
      payload: { text: '[Runtime] 首次加载浏览器 Python 3.12 (Pyodide WASM) 引擎中，请稍候...' },
    });
    const pyodide = await loadPyodideWithFallback();

    const manifestRes = await fetch('/pyodide-sdk/manifest.json');
    if (!manifestRes.ok) {
      throw new Error(`Failed to load agent_lab_sdk manifest (HTTP ${manifestRes.status}).`);
    }
    const manifest = (await manifestRes.json()) as { files: Record<string, string> };

    pyodide.FS.mkdirTree('/home/pyodide/agent_lab_sdk');
    for (const [name, content] of Object.entries(manifest.files)) {
      pyodide.FS.writeFile(`/home/pyodide/agent_lab_sdk/${name}`, content);
    }

    await pyodide.runPythonAsync(`
import sys
if '/home/pyodide' not in sys.path:
    sys.path.insert(0, '/home/pyodide')
`);
    return pyodide;
  })().catch((err) => {
    pyodidePromise = null;
    throw err;
  });

  return pyodidePromise;
}

async function loadScenario(labId: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`/fixtures/${encodeURIComponent(labId)}-scenario.json`);
    if (!res.ok) return { rules: [], fallback: { content: 'Simulator ready.' } };
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return { rules: [], fallback: { content: 'Simulator ready.' } };
  }
}

self.onmessage = async (ev: MessageEvent<WorkerRunMessage>) => {
  if (ev.data?.type !== 'run') return;
  const req = ev.data.request;
  const backend = req.pyodideBackend ?? 'simulator';

  try {
    const pyodide = await getPyodide();
    const scenario = backend === 'simulator' ? await loadScenario(req.labId) : {};

    pyodide.FS.mkdirTree('/home/pyodide/workspace');
    for (const [filename, content] of Object.entries(req.files)) {
      const safeName = filename.replace(/^\/+/, '').replace(/\.\./g, '');
      pyodide.FS.writeFile(`/home/pyodide/workspace/${safeName}`, content);
    }

    pyodide.globals.set('__emit_js_event__', (jsonStr: string) => {
      try {
        postEvent(JSON.parse(jsonStr) as AgentTraceEvent);
      } catch {
        // Ignore malformed event
      }
    });

    pyodide.globals.set('__scenario_json__', JSON.stringify(scenario));
    pyodide.globals.set('__backend_mode__', backend);
    pyodide.globals.set('__default_model__', req.llmConfig?.model || 'sim-default');
    pyodide.globals.set('__entry_file__', `/home/pyodide/workspace/${req.entryPoint}`);

    // Synchronous XHR transport inside Worker only when running live BYOK mode
    pyodide.globals.set('__live_proxy_call__', (payloadJson: string) => {
      const cfg = req.llmConfig;
      if (!cfg?.provider) {
        throw new Error('Live mode requires selecting a provider in BYOK settings.');
      }
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/llm-proxy', false);
      xhr.setRequestHeader('content-type', 'application/json');
      xhr.setRequestHeader('x-llm-provider', cfg.provider);
      if (cfg.apiKey) xhr.setRequestHeader('x-llm-api-key', cfg.apiKey);
      if (cfg.baseUrl) xhr.setRequestHeader('x-llm-base-url', cfg.baseUrl);
      xhr.send(payloadJson);
      if (xhr.status < 200 || xhr.status >= 300) {
        throw new Error(`LLM proxy error (HTTP ${xhr.status}): ${xhr.responseText.slice(0, 300)}`);
      }
      return xhr.responseText;
    });

    const runnerBootstrap = `
import io, json, sys, traceback
from contextlib import redirect_stdout, redirect_stderr
from agent_lab_sdk import AgentLabClient, LabAssertions, TraceEmitter

def _sink(ev):
    __emit_js_event__(json.dumps(ev, ensure_ascii=False))

emitter = TraceEmitter(sink=_sink)
assertions = LabAssertions(emitter)
scenario = json.loads(__scenario_json__)

def _live_transport(payload):
    raw = __live_proxy_call__(json.dumps(payload, ensure_ascii=False))
    return json.loads(raw)

client = AgentLabClient(
    backend=__backend_mode__,
    scenario=scenario,
    transport=_live_transport if __backend_mode__ == "live" else None,
    emitter=emitter,
    default_model=__default_model__,
)

stdout_buf = io.StringIO()
stderr_buf = io.StringIO()
ok = True
err_msg = None

try:
    with open(__entry_file__, "r", encoding="utf-8") as f:
        code = f.read()
    ns = {"__name__": "__main__", "client": client, "assertions": assertions, "emitter": emitter}
    with redirect_stdout(stdout_buf), redirect_stderr(stderr_buf):
        exec(compile(code, __entry_file__, "exec"), ns)
        if callable(ns.get("run_lab")):
            ns["run_lab"](client, assertions, emitter)
except Exception:
    ok = False
    err_msg = traceback.format_exc()

out_text = stdout_buf.getvalue()
if out_text:
    emitter.emit("stdout", {"text": out_text})
err_text = stderr_buf.getvalue()
if err_text:
    emitter.emit("stderr", {"text": err_text})

summary = assertions.summary()
all_passed = ok and (summary["total"] == 0 or summary["passed"] == summary["total"])
emitter.emit("run_complete", {"ok": all_passed, "summary": summary, "error": err_msg})
`;
    await pyodide.runPythonAsync(runnerBootstrap);
  } catch (err) {
    postEvent({
      eventId: `worker-err-${Date.now()}`,
      timestampMs: Date.now(),
      kind: 'run_complete',
      payload: {
        ok: false,
        error: err instanceof Error ? err.message : 'Pyodide execution failed',
      },
    });
  }
};
