// Classic Web Worker fallback for browsers where ES Module workers or dynamic import() are restricted

const PYODIDE_CDN_MIRRORS = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://fastly.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://gcore.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://unpkg.com/pyodide@0.27.5/',
];

const MIRROR_TIMEOUT_MS = 20_000;
let pyodidePromise = null;

function postEvent(event) {
  self.postMessage({ type: 'event', event });
}

function ensureTrailingSlash(url) {
  return url.endsWith('/') ? url : url + '/';
}

function withTimeout(promise, ms, label) {
  return new Promise(function (resolve, reject) {
    const timer = setTimeout(function () {
      reject(new Error(label + ' timed out after ' + ms + 'ms'));
    }, ms);
    promise.then(
      function (val) {
        clearTimeout(timer);
        resolve(val);
      },
      function (err) {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function loadPyodideClassicWithFallback(customIndexUrl) {
  const candidates = (customIndexUrl ? [ensureTrailingSlash(customIndexUrl)] : []).concat(PYODIDE_CDN_MIRRORS);
  let lastError = null;

  for (let i = 0; i < candidates.length; i += 1) {
    const indexURL = ensureTrailingSlash(candidates[i]);
    try {
      if (i > 0) {
        postEvent({
          eventId: 'py-mirror-' + Date.now() + '-' + i,
          timestampMs: Date.now(),
          kind: 'stdout',
          payload: {
            text: '[Runtime] 主镜像超时或不可达，正在自动切换备用镜像 (' + (i + 1) + '/' + candidates.length + ')...',
          },
        });
      }
      if (typeof self.loadPyodide !== 'function') {
        importScripts(indexURL + 'pyodide.js');
      }
      if (typeof self.loadPyodide !== 'function') {
        throw new Error('loadPyodide not exposed by ' + indexURL);
      }
      return await withTimeout(
        self.loadPyodide({ indexURL: indexURL }),
        MIRROR_TIMEOUT_MS,
        'loadPyodide ' + indexURL
      );
    } catch (err) {
      lastError = err;
    }
  }
  const detail = lastError instanceof Error ? lastError.message : String(lastError || 'unknown');
  throw new Error(
    '浏览器 Python (Pyodide) 引擎 CDN 镜像均加载失败（' + detail + '）。请检查网络连接，或直接点击下方「改用零等待只读回放」。'
  );
}

async function getPyodide(customIndexUrl) {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async function () {
    postEvent({
      eventId: 'py-init-' + Date.now(),
      timestampMs: Date.now(),
      kind: 'stdout',
      payload: {
        text: '[Runtime] 正在通过兼容模式加载浏览器 Python 3.12 (Pyodide WASM) 引擎，请稍候...',
      },
    });
    const pyodide = await loadPyodideClassicWithFallback(customIndexUrl);

    const manifestUrl = new URL('/pyodide-sdk/manifest.json', self.location.origin).href;
    const manifestRes = await fetch(manifestUrl);
    if (!manifestRes.ok) {
      throw new Error('Failed to load agent_lab_sdk manifest (HTTP ' + manifestRes.status + ').');
    }
    const manifest = await manifestRes.json();

    pyodide.FS.mkdirTree('/home/pyodide/agent_lab_sdk');
    const entries = Object.entries(manifest.files || {});
    for (let i = 0; i < entries.length; i += 1) {
      pyodide.FS.writeFile('/home/pyodide/agent_lab_sdk/' + entries[i][0], String(entries[i][1]));
    }

    await pyodide.runPythonAsync(
      "import sys\nif '/home/pyodide' not in sys.path:\n    sys.path.insert(0, '/home/pyodide')\n"
    );
    return pyodide;
  })().catch(function (err) {
    pyodidePromise = null;
    throw err;
  });

  return pyodidePromise;
}

async function loadScenario(labId) {
  try {
    const url = new URL('/fixtures/' + encodeURIComponent(labId) + '-scenario.json', self.location.origin).href;
    const res = await fetch(url);
    if (!res.ok) return { rules: [], fallback: { content: 'Simulator ready.' } };
    return await res.json();
  } catch {
    return { rules: [], fallback: { content: 'Simulator ready.' } };
  }
}

self.addEventListener('error', function (event) {
  event.preventDefault();
  postEvent({
    eventId: 'worker-global-err-' + Date.now(),
    timestampMs: Date.now(),
    kind: 'run_complete',
    payload: { ok: false, error: event.message || 'Pyodide classic worker runtime error.' },
  });
});

self.addEventListener('unhandledrejection', function (event) {
  event.preventDefault();
  const reason = event.reason;
  postEvent({
    eventId: 'worker-rej-' + Date.now(),
    timestampMs: Date.now(),
    kind: 'run_complete',
    payload: {
      ok: false,
      error: reason instanceof Error ? reason.message : String(reason || 'Unhandled Pyodide worker rejection.'),
    },
  });
});

const RUNNER_BOOTSTRAP = `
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

self.onmessage = async function (ev) {
  if (!ev.data || ev.data.type !== 'run') return;
  const req = ev.data.request;
  const customIndexUrl = ev.data.pyodideIndexUrl || '';
  const backend = req.pyodideBackend || 'simulator';

  try {
    const pyodide = await getPyodide(customIndexUrl);
    const scenario = backend === 'simulator' ? await loadScenario(req.labId) : {};

    pyodide.FS.mkdirTree('/home/pyodide/workspace');
    const fileEntries = Object.entries(req.files || {});
    for (let i = 0; i < fileEntries.length; i += 1) {
      const safeName = fileEntries[i][0].replace(/^\/+/, '').replace(/\.\./g, '');
      pyodide.FS.writeFile('/home/pyodide/workspace/' + safeName, String(fileEntries[i][1]));
    }

    pyodide.globals.set('__emit_js_event__', function (jsonStr) {
      try {
        postEvent(JSON.parse(jsonStr));
      } catch {
        // Ignore malformed event
      }
    });

    pyodide.globals.set('__scenario_json__', JSON.stringify(scenario));
    pyodide.globals.set('__backend_mode__', backend);
    pyodide.globals.set('__default_model__', (req.llmConfig && req.llmConfig.model) || 'sim-default');
    pyodide.globals.set('__entry_file__', '/home/pyodide/workspace/' + req.entryPoint);

    pyodide.globals.set('__live_proxy_call__', function (payloadJson) {
      const cfg = req.llmConfig;
      if (!cfg || !cfg.provider) {
        throw new Error('真实模型模式请先在 BYOK 设置中填写 API Key 与厂商。');
      }
      const proxyUrl = new URL('/api/llm-proxy', self.location.origin).href;
      const xhr = new XMLHttpRequest();
      xhr.open('POST', proxyUrl, false);
      xhr.setRequestHeader('content-type', 'application/json');
      xhr.setRequestHeader('x-llm-provider', cfg.provider);
      if (cfg.apiKey) xhr.setRequestHeader('x-llm-api-key', cfg.apiKey);
      if (cfg.baseUrl) xhr.setRequestHeader('x-llm-base-url', cfg.baseUrl);
      xhr.send(payloadJson);
      if (xhr.status < 200 || xhr.status >= 300) {
        throw new Error('LLM proxy error (HTTP ' + xhr.status + '): ' + xhr.responseText.slice(0, 300));
      }
      return xhr.responseText;
    });

    await pyodide.runPythonAsync(RUNNER_BOOTSTRAP);
  } catch (err) {
    postEvent({
      eventId: 'worker-err-' + Date.now(),
      timestampMs: Date.now(),
      kind: 'run_complete',
      payload: {
        ok: false,
        error: err instanceof Error ? err.message : 'Pyodide execution failed',
      },
    });
  }
};
