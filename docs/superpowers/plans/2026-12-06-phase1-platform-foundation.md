# AgentCraft Phase 1 — Platform Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and end-to-end verify the Phase 1 foundation of AgentCraft — a public-facing interactive AI Agent learning platform for C# engineers — including the monorepo, `agent_lab_sdk` deterministic zero-Key simulator & LCP KV-Cache accounting engine, Velite strong-typed content pipeline, public-safe `/api/llm-proxy`, `ReplayRunner` + `PyodideWorkerRunner`, IndexedDB progress/skill-radar store, three-pane Workbench UI, and `/tech-radar` page verified with a runnable seed slice.

**Architecture:** A pnpm + uv monorepo housing a Next.js 15 (App Router, TypeScript strict) web application (`apps/web`), typed MDX/YAML knowledge assets (`content/`), and a pure-Python `agent_lab_sdk` package (`labs/packages/agent_lab_sdk`) that runs both natively in `pytest` and inside an isolated browser Pyodide Web Worker. All lab execution flows through one pluggable `LabExecutionRunner` contract (`replay` read-only fixtures, `pyodide` zero-Key deterministic simulator default, or `pyodide` BYOK `live` mode via a stateless, zero-logging, allowlist-locked `/api/llm-proxy`).

**Tech Stack:** Node 22+ (local v25.2.1), pnpm, Next.js 15+, React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui, Velite + Zod, Vitest, Dexie.js (IndexedDB), Pyodide v0.27+ (Web Worker), CodeMirror 6 (`@uiw/react-codemirror` + `@codemirror/lang-python`, chosen over Monaco for leaner bundle & zero-worker-conflict with Pyodide while keeping VS Code keybindings, line numbers & syntax highlighting), Upstash Redis (`@upstash/ratelimit`), Python 3.12, `uv`, `pytest`.

**Spec:** [2026-12-05-ai-agent-learning-platform-design.md](file:///c:/Users/Software/Gemini%20Project/LLMAgent/docs/superpowers/specs/2026-12-05-ai-agent-learning-platform-design.md)

> **Multi-Phase Plan Scope Note:** Per spec §6, this system is decomposed into 5 independent phase plans so each phase ships working, testable software on its own:
> 1. **Phase 1 (this plan):** Platform foundation, `agent_lab_sdk` simulator, Velite pipeline, `/api/llm-proxy`, Pyodide/Replay runners, IndexedDB, Workbench shell & `/tech-radar` with seed slice.
> 2. **Phase 2 (next plan):** 4 X-Ray interactive visualizers + Stage 0 & Stage 1 full original content (9 chapters, 12 cases incl. ShopPilot v0.1→v0.2, 9 labs, 2 capstones).
> 3. **Phase 3:** `agent-lab verify` offline CLI + receipt importer + `.devcontainer` + Stage 2 & Stage 3 full content.
> 4. **Phase 4:** Eval & Statistical Significance Sandbox + Stage 4 & Stage 5 full content.
> 5. **Phase 5:** Multi-Agent Topology Visualizer + Stage 6 full content (.NET 9 bridge + Capstone 6) + `/tech-radar` full 2026+ cards + Lighthouse ≥ 90 polish.

---

## Global Constraints

- Public deployment default (`DEPLOY_MODE=public`): `/api/llm-proxy` MUST ONLY forward to the 5 hardcoded HTTPS hosts (`api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com`, `api.deepseek.com`, `openrouter.ai`); arbitrary `custom baseUrl` and private/loopback/metadata IPs MUST be rejected.
- Local override (`DEPLOY_MODE=local` AND `ALLOW_LOCAL_LLM=true`): enables `localhost:11434` (Ollama) and explicit custom `baseUrl` for local development only.
- BYOK API Key zero-leakage: keys default to browser `sessionStorage` (opt-in `localStorage` only with explicit risk warning); `/api/llm-proxy` MUST be stateless and NEVER log or persist `Authorization`, `x-api-key`, request bodies, or response bodies.
- `/api/llm-proxy` hard limits: request body ≤ `2 * 1024 * 1024` bytes (2 MB); streaming request timeout ≤ `60_000` ms; per-IP sliding-window rate limiting via Upstash Redis (graceful in-memory fallback when `UPSTASH_REDIS_REST_URL` is unset).
- Pyodide isolation: runs strictly inside a dedicated Web Worker with zero DOM/`localStorage` access; hard execution timeout default `15_000` ms enforced via `worker.terminate()` followed by clean Worker respawn; lazy-loaded only when entering a lab view.
- Content IP & schema compliance: 100% original teaching copy; every chapter MUST specify `masteryLevel ('L1'|'L2'|'L3'|'L4')`, `maturity ('production'|'frontier'|'mixed')`, `extensionTiers: { l1Ids, l2Ids, l3Ids }`, and `lastReviewedAt` (ISO date `YYYY-MM-DD`).
- All external runner calls MUST conform verbatim to `LabRunRequest`, `AgentTraceEvent`, and `LabExecutionRunner` from Spec §5.3.4.
- Windows development environment note: pnpm commands that install/modify packages run with `BypassSandbox: true`; run tests/builds inside standard environment.

## Review Focus

1. **Proxy SSRF & host spoofing bypass:** Inputs like `https://api.openai.com.evil.com/v1/chat/completions`, `http://api.openai.com/...` (TLS downgrade), `https://user@127.0.0.1/v1`, or `provider: 'custom'` under `DEPLOY_MODE=public` must return HTTP `403` before any network call, and error responses/logs must never echo the API key. *(Pinned in Task 4 & Task 5)*
2. **Pyodide infinite loop / worker hang:** Learner code `while True: pass` must terminate at `timeoutMs` via `worker.terminate()`, emit a `run_complete` error event with timeout diagnostics, and allow the next run to succeed cleanly on a respawned Worker. *(Pinned in Task 7)*
3. **Anthropic SSE chunk fragmentation & interleaved thinking/tool blocks:** Partial SSE frames split mid-UTF-8/JSON across chunks and interleaved `thinking_delta` + `text_delta` + `input_json_delta` blocks must produce valid OpenAI-compatible SSE chunks with zero dropped tokens and intact tool-call arguments. *(Pinned in Task 5)*
4. **Corrupted or incompatible IndexedDB JSON import:** Importing malformed JSON, wrong `schemaVersion`, or missing required fields must fail atomically with a structured error and leave existing IndexedDB records untouched. *(Pinned in Task 8)*
5. **Velite content cross-reference & completeness drift:** A chapter missing any tier in `extensionTiers` (`l1Ids`/`l2Ids`/`l3Ids`), referencing a nonexistent `caseId`/`labId`, or using an invalid `lastReviewedAt` must fail schema validation at build time. *(Pinned in Task 3)*

---

## File Structure Map

```text
LLMAgent/
├── .gitignore
├── package.json                                  # Root pnpm scripts (dev, build, test, lint)
├── pnpm-workspace.yaml                           # packages: ['apps/*']
├── .github/workflows/ci.yml                      # Web lint/test/build + Python pytest CI
├── labs/
│   ├── pyproject.toml                            # uv workspace root (Python >=3.12)
│   └── packages/agent_lab_sdk/
│       ├── pyproject.toml
│       ├── src/agent_lab_sdk/
│       │   ├── __init__.py                       # Public exports
│       │   ├── events.py                         # AgentTraceEvent & TraceEmitter
│       │   ├── lcp_cache.py                      # Longest-Common-Prefix KV-Cache simulator
│       │   ├── simulator.py                      # Deterministic scenario LLM stub
│       │   ├── assertions.py                     # LabAssertions emitting assertion_result events
│       │   └── client.py                         # AgentLabClient (simulator | live OpenAI-compat)
│       └── tests/
│           ├── test_lcp_cache.py
│           ├── test_simulator.py
│           ├── test_assertions.py
│           └── test_client.py
├── content/                                      # Phase 1 seed vertical slice (original copy)
│   ├── stages/stage-00/ch-00-01-first-agent.mdx
│   ├── cases/case-00-01-shoppilot-v01.yaml
│   ├── extensions/
│   │   ├── ext-00-l1-token-intuition.mdx
│   │   ├── ext-00-l2-model-landscape.mdx
│   │   └── ext-00-l3-bitter-lesson-flywheel.mdx
│   ├── quizzes/quiz-00-01.yaml
│   ├── tech-radar/2026-core-radar.yaml
│   └── fixtures/
│       ├── lab-00-03-replay.json                 # Golden read-only replay trace
│       └── lab-00-03-scenario.json               # Deterministic simulator rules for Pyodide
└── apps/web/
    ├── package.json
    ├── tsconfig.json
    ├── next.config.ts
    ├── vitest.config.ts
    ├── velite.config.ts                          # Zod schemas + cross-ref integrity validator
    ├── public/pyodide-sdk/                       # Bundled pure-Python agent_lab_sdk wheel/files
    ├── src/
    │   ├── lib/
    │   │   ├── types/runner.ts                   # Spec §5.3.4 contracts
    │   │   ├── content/validate-refs.ts          # Cross-reference validator (unit-tested)
    │   │   ├── proxy/
    │   │   │   ├── policy.ts                     # Allowlist, DEPLOY_MODE, SSRF & size guard
    │   │   │   ├── rate-limit.ts                 # Upstash sliding window + memory fallback
    │   │   │   └── anthropic-adapter.ts          # Anthropic SSE -> OpenAI SSE translator
    │   ├── runners/
    │   │   ├── replay-runner.ts                  # ReplayRunner (LabExecutionRunner)
    │   │   └── pyodide-runner.ts                 # PyodideWorkerRunner (LabExecutionRunner)
    │   ├── workers/
    │   │   └── pyodide.worker.ts                 # Isolated WASM Python worker + SDK bridge
    │   ├── store/
    │   │   ├── db.ts                             # Dexie IndexedDB tables + 7-dim skill radar
    │   │   ├── export-import.ts                  # Atomic Zod-validated JSON backup/restore
    │   │   └── key-store.ts                      # sessionStorage-default BYOK store
    │   ├── components/workbench/
    │   │   ├── WorkbenchShell.tsx                # Responsive 3-pane layout
    │   │   ├── CSharpAnalogyCard.tsx             # Collapsible C# -> Python/Agent bridge
    │   │   ├── MaturityBadge.tsx                 # Production vs Frontier badge
    │   │   ├── ExtensionHub.tsx                  # L1 / L2 / L3 progressive extension tabs
    │   │   ├── LabPanel.tsx                      # CodeMirror + Mode Switcher + Event/Assertion log
    │   │   └── ByokSettingsDialog.tsx            # Provider/Key dialog with sessionStorage default
    │   └── app/
    │       ├── layout.tsx
    │       ├── page.tsx                          # Landing + 4-Tier Learning Map
    │       ├── learn/[stage]/[chapter]/page.tsx  # Interactive Workbench route
    │       ├── tech-radar/page.tsx               # 4-ring filterable 2026+ Tech Radar
    │       ├── progress/page.tsx                 # 7-dim Skill Radar + Backup/Import + Notes export
    │       └── api/llm-proxy/route.ts            # Stateless streaming proxy handler
    └── tests/
        ├── content-refs.test.ts
        ├── proxy-policy.test.ts
        ├── rate-limit.test.ts
        ├── anthropic-adapter.test.ts
        ├── llm-proxy-route.test.ts
        ├── replay-runner.test.ts
        ├── pyodide-runner.test.ts
        ├── store-export-import.test.ts
        └── workbench-ui.test.tsx
```

---

## Tasks

### Task 1: Monorepo & Toolchain Bootstrap

**Files:**
- Create: `.gitignore`, `package.json`, `pnpm-workspace.yaml`, `.github/workflows/ci.yml`
- Create: `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/next.config.ts`, `apps/web/vitest.config.ts`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/page.tsx`, `apps/web/src/app/globals.css`
- Create: `labs/pyproject.toml`, `labs/packages/agent_lab_sdk/pyproject.toml`, `labs/packages/agent_lab_sdk/src/agent_lab_sdk/__init__.py`
- Test: `apps/web/tests/smoke.test.ts`, `labs/packages/agent_lab_sdk/tests/test_smoke.py`

**Interfaces:**
- Consumes: none
- Produces: runnable `pnpm --filter @agentcraft/web test`, `pnpm --filter @agentcraft/web build`, and `uv --directory labs run pytest` workspace commands plus initialized Git repo.

- [ ] **Step 1: Initialize Git repo and ensure `pnpm` is available**

Run: `git init` and (if `pnpm` is missing) `corepack enable pnpm` (or `npm install -g pnpm`).
Expected: `git status` reports initialized repo; `pnpm -v` prints version ≥ `9.0.0`.

- [ ] **Step 2: Create root workspace configs (`.gitignore`, `pnpm-workspace.yaml`, `package.json`) and Python `uv` workspace (`labs/pyproject.toml`, `labs/packages/agent_lab_sdk/pyproject.toml`)**

Root `package.json` exposes scripts: `"dev": "pnpm --filter @agentcraft/web dev"`, `"build": "pnpm --filter @agentcraft/web build"`, `"test": "pnpm --filter @agentcraft/web test"`, `"lint": "pnpm --filter @agentcraft/web lint"`.
`labs/pyproject.toml` sets `requires-python = ">=3.12"`, workspace member `packages/agent_lab_sdk`, dev dependency `pytest>=8.3`.
`labs/packages/agent_lab_sdk/pyproject.toml` declares zero heavy native dependencies (pure Python + `pydantic>=2.9` optional or stdlib-only `dataclasses` so it loads instantaneously inside Pyodide WASM — **use Python 3.12 stdlib-only inside `agent_lab_sdk` core** so zero extra wheels are needed in Pyodide!).

- [ ] **Step 3: Scaffold `apps/web` (`package.json`, `tsconfig.json` strict, `next.config.ts`, `vitest.config.ts`, minimal `layout.tsx` & `page.tsx`)**

Include dependencies in `apps/web/package.json`: `next`, `react`, `react-dom`, `zod`, `dexie`, `lucide-react`, `recharts`, `velite`, `@uiw/react-codemirror`, `@codemirror/lang-python`, `@upstash/ratelimit`, `@upstash/redis`; devDependencies: `typescript`, `@types/node`, `@types/react`, `tailwindcss`, `@tailwindcss/postcss`, `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `fake-indexeddb`.
Install with `pnpm install` (`BypassSandbox: true` on Windows) and `uv --directory labs sync`.

- [ ] **Step 4: Write failing smoke tests for web and Python**

```ts
// apps/web/tests/smoke.test.ts
import { describe, expect, it } from 'vitest';
import { APP_NAME } from '../src/lib/constants';

describe('workspace smoke', () => {
  it('exports application name', () => {
    expect(APP_NAME).toBe('AgentCraft');
  });
});
```

```python
# labs/packages/agent_lab_sdk/tests/test_smoke.py
import agent_lab_sdk

def test_sdk_version():
    assert agent_lab_sdk.__version__ == "0.1.0"
```

- [ ] **Step 5: Run smoke tests to verify both fail**

Run: `pnpm --filter @agentcraft/web test` and `uv --directory labs run pytest`
Expected: Both FAIL (missing `APP_NAME` and missing `__version__`).

- [ ] **Step 6: Implement minimal exports (`apps/web/src/lib/constants.ts`, `labs/packages/agent_lab_sdk/src/agent_lab_sdk/__init__.py`) and `.github/workflows/ci.yml`**

`APP_NAME = 'AgentCraft'`; `__version__ = "0.1.0"`. CI workflow runs `pnpm test`, `pnpm build`, and `uv --directory labs run pytest`.

- [ ] **Step 7: Run tests and verify both pass**

Run: `pnpm --filter @agentcraft/web test` and `uv --directory labs run pytest`
Expected: Both PASS (2/2 green).

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "chore: bootstrap pnpm + uv monorepo with web and sdk smoke tests"
```

---

### Task 2: `agent_lab_sdk` Core Python Engine (Events, LCP KV-Cache Simulator, Scenario LLM Stub, Assertions & Client)

**Files:**
- Create: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/events.py`
- Create: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/lcp_cache.py`
- Create: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/simulator.py`
- Create: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/assertions.py`
- Create: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/client.py`
- Modify: `labs/packages/agent_lab_sdk/src/agent_lab_sdk/__init__.py`
- Test: `labs/packages/agent_lab_sdk/tests/test_lcp_cache.py`, `test_simulator.py`, `test_assertions.py`, `test_client.py`

**Interfaces:**
- Consumes: Python 3.12 stdlib only (`dataclasses`, `json`, `re`, `time`, `uuid`, `urllib.request`, `typing`).
- Produces:
  - `TraceEvent(event_id: str, timestamp_ms: int, kind: EventKind, payload: dict[str, Any])` with `.to_dict()` matching TS `AgentTraceEvent` (`eventId`, `timestampMs`, `kind`, `payload`).
  - `TraceEmitter(sink: Callable[[dict[str, Any]], None] | None = None)` with `.emit(kind, payload)`, `.events`, and `.save_fixture(path: Path) -> None` (golden fixture recorder for `content/fixtures/`).
  - `LcpCacheTracker.evaluate(messages: list[dict[str, Any]], tools: list[dict[str, Any]] | None = None) -> CacheMetrics` returning `total_tokens`, `cached_tokens`, `uncached_tokens`, `cache_hit_ratio`, `divergence_index`, `segment_breakdown`.
  - `DeterministicSimulator(scenario: dict[str, Any])` with `.complete(messages, tools) -> dict[str, Any]` (OpenAI-compatible response dict including `usage.prompt_tokens_details.cached_tokens`).
  - `LabAssertions(emitter: TraceEmitter)` with `.check(name: str, condition: bool, message: str = "") -> bool` and `.summary() -> dict[str, int]`.
  - `AgentLabClient(backend: Literal["simulator", "live"] = "simulator", scenario: dict | None = None, transport: Callable | None = None, emitter: TraceEmitter | None = None)` with `.chat_completions(messages, tools=None, model="sim-default") -> dict[str, Any]`.

- [ ] **Step 1: Write failing tests for LCP KV-Cache accounting (`test_lcp_cache.py`)**

```python
from agent_lab_sdk.lcp_cache import LcpCacheTracker

def test_stable_prefix_hits_cache_on_second_turn():
    tracker = LcpCacheTracker()
    m1 = [{"role": "system", "content": "You are ShopPilot. Always verify order IDs."}, {"role": "user", "content": "Check ORD-1001"}]
    r1 = tracker.evaluate(m1)
    assert r1.cached_tokens == 0
    assert r1.total_tokens > 0

    m2 = m1 + [{"role": "assistant", "content": "Checking..."}, {"role": "user", "content": "Thanks"}]
    r2 = tracker.evaluate(m2)
    assert r2.cached_tokens == r1.total_tokens
    assert r2.cache_hit_ratio > 0.5

def test_dynamic_timestamp_in_system_prompt_destroys_cache():
    tracker = LcpCacheTracker()
    r1 = tracker.evaluate([{"role": "system", "content": "Now: 2026-12-06 10:00:01. You are ShopPilot."}, {"role": "user", "content": "Hi"}])
    r2 = tracker.evaluate([{"role": "system", "content": "Now: 2026-12-06 10:00:05. You are ShopPilot."}, {"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"}])
    assert r1.total_tokens > 0
    assert r2.cached_tokens < 4  # diverges immediately at timestamp
    assert r2.cache_hit_ratio < 0.2
```

- [ ] **Step 2: Write failing tests for deterministic simulator, assertions, and client (`test_simulator.py`, `test_assertions.py`, `test_client.py`)**

```python
# test_simulator.py
from agent_lab_sdk.simulator import DeterministicSimulator

def test_simulator_triggers_tool_call_then_final_answer():
    scenario = {
        "rules": [
            {
                "when_has_tool": "get_order_status",
                "when_last_role": "user",
                "when_user_contains": "ORD-1001",
                "response": {
                    "reasoning_content": "Need to look up ORD-1001 via tool.",
                    "tool_calls": [{"id": "call_1", "type": "function", "function": {"name": "get_order_status", "arguments": "{\"order_id\": \"ORD-1001\"}"}}]
                }
            },
            {
                "when_last_role": "tool",
                "response": {"content": "Order ORD-1001 is Shipped."}
            }
        ],
        "fallback": {"content": "Please provide an order ID."}
    }
    sim = DeterministicSimulator(scenario)
    tools = [{"type": "function", "function": {"name": "get_order_status"}}]
    res1 = sim.complete([{"role": "user", "content": "Where is ORD-1001?"}], tools=tools)
    assert res1["choices"][0]["message"]["tool_calls"][0]["function"]["name"] == "get_order_status"

    res2 = sim.complete([
        {"role": "user", "content": "Where is ORD-1001?"},
        res1["choices"][0]["message"],
        {"role": "tool", "tool_call_id": "call_1", "content": "{\"status\": \"Shipped\"}"}
    ], tools=tools)
    assert "Shipped" in res2["choices"][0]["message"]["content"]
```

```python
# test_assertions.py & test_client.py
from agent_lab_sdk import AgentLabClient, LabAssertions, TraceEmitter

def test_client_emits_llm_request_and_response_events(tmp_path):
    captured = []
    emitter = TraceEmitter(sink=captured.append)
    client = AgentLabClient(backend="simulator", scenario={"rules": [], "fallback": {"content": "ok"}}, emitter=emitter)
    out = client.chat_completions([{"role": "user", "content": "ping"}])
    assert out["choices"][0]["message"]["content"] == "ok"
    kinds = [e["kind"] for e in captured]
    assert "llm_request" in kinds and "llm_response" in kinds
    assert "cached_tokens" in captured[-1]["payload"]
    fixture_file = tmp_path / "recorded.json"
    emitter.save_fixture(fixture_file)
    assert json.loads(fixture_file.read_text(encoding="utf-8")) == captured

def test_assertions_emits_pass_and_fail_events():
    captured = []
    assertions = LabAssertions(TraceEmitter(sink=captured.append))
    assert assertions.check("has_order", True, "found") is True
    assert assertions.check("cache_hit", False, "too low") is False
    assert assertions.summary() == {"passed": 1, "total": 2}
    assert [e["kind"] for e in captured] == ["assertion_result", "assertion_result"]
```

- [ ] **Step 3: Run pytest to verify tests fail**

Run: `uv --directory labs run pytest`
Expected: FAIL with `ModuleNotFoundError`.

- [ ] **Step 4: Implement `events.py`, `lcp_cache.py`, `simulator.py`, `assertions.py`, `client.py`, and re-export in `__init__.py`**

Key design details:
- `lcp_cache.py`: Serialize `tools` + each message deterministically into canonical tokens (`re.findall(r"[\u4e00-\u9fff]|[A-Za-z0-9_]+|[^\s]", text)`), compute longest common token prefix against the previous turn's token list (keeping highest prefix match across history like RadixAttention), and return `CacheMetrics` including per-segment cached/uncached token spans for the frontend Prefix Inspector.
- `simulator.py`: Evaluates ordered scenario rules (`when_has_tool`, `when_missing_tool`, `when_last_role`, `when_user_contains`, `when_system_contains`, `when_turn_gte`) and returns a standard OpenAI Chat Completions JSON dict.
- `client.py`: In `simulator` mode, invokes `LcpCacheTracker` + `DeterministicSimulator` and emits `llm_request`, `llm_delta`, `llm_response`. In `live` mode, delegates HTTP POST to injected `transport` (in Pyodide Web Worker, bridged to `/api/llm-proxy` via JS `fetch`; in local Python, stdlib `urllib`).

- [ ] **Step 5: Run pytest to verify all SDK tests pass**

Run: `uv --directory labs run pytest -v`
Expected: PASS (all SDK unit tests green).

- [ ] **Step 6: Commit**

```bash
git add labs/
git commit -m "feat(sdk): implement stdlib agent_lab_sdk with LCP cache tracker and deterministic simulator"
```

---

### Task 3: Typed Content Pipeline with Velite + Zod & Phase 1 Seed Content Slice

**Files:**
- Create: `apps/web/src/lib/content/validate-refs.ts`
- Create: `apps/web/velite.config.ts`
- Create: `content/stages/stage-00/ch-00-01-first-agent.mdx`
- Create: `content/cases/case-00-01-shoppilot-v01.yaml`
- Create: `content/extensions/ext-00-l1-token-intuition.mdx`, `ext-00-l2-model-landscape.mdx`, `ext-00-l3-bitter-lesson-flywheel.mdx`
- Create: `content/quizzes/quiz-00-01.yaml`
- Create: `content/tech-radar/2026-core-radar.yaml`
- Create: `content/fixtures/lab-00-03-replay.json`, `content/fixtures/lab-00-03-scenario.json`
- Test: `apps/web/tests/content-refs.test.ts`

**Interfaces:**
- Consumes: Spec §3.2, §3.3, §3.5, §5.5 content schema definitions.
- Produces:
  - `validateContentIntegrity(bundle: ContentBundle): ContentValidationResult` returning `{ ok: boolean; errors: string[] }`.
  - Velite build outputs (`chapters`, `cases`, `extensions`, `quizzes`, `techRadar`) typed & importable via `#site/content`.

- [ ] **Step 1: Write failing tests pinning Review Focus #5 (cross-reference & completeness drift)**

```ts
// apps/web/tests/content-refs.test.ts
import { describe, expect, it } from 'vitest';
import { validateContentIntegrity } from '../src/lib/content/validate-refs';

describe('validateContentIntegrity', () => {
  const validBundle = {
    chapters: [{
      id: 'ch-00-01', masteryLevel: 'L1', stage: 0, order: 1, title: 'T',
      maturity: 'production', lastReviewedAt: '2026-12-06',
      caseIds: ['case-00-01'], labIds: ['lab-00-03'],
      extensionTiers: { l1Ids: ['ext-l1'], l2Ids: ['ext-l2'], l3Ids: ['ext-l3'] },
      quizId: 'quiz-00-01',
    }],
    cases: [{ id: 'case-00-01' }],
    extensions: [{ id: 'ext-l1', tier: 'L1' }, { id: 'ext-l2', tier: 'L2' }, { id: 'ext-l3', tier: 'L3' }],
    quizzes: [{ id: 'quiz-00-01' }],
    fixtures: ['lab-00-03'],
  };

  it('accepts a complete, cross-referenced bundle', () => {
    expect(validateContentIntegrity(validBundle)).toEqual({ ok: true, errors: [] });
  });

  it('fails when any extension tier (L1/L2/L3) is empty', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].extensionTiers.l3Ids = [];
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    expect(res.errors.join(' ')).toContain('l3Ids');
  });

  it('fails when caseId, labId, quizId, or extensionId does not exist or tier mismatches', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].caseIds = ['missing-case'];
    broken.chapters[0].extensionTiers.l1Ids = ['ext-l2']; // wrong tier
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('fails on invalid ISO date lastReviewedAt', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].lastReviewedAt = '2026/12/06';
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @agentcraft/web test tests/content-refs.test.ts`
Expected: FAIL with missing module `validate-refs`.

- [ ] **Step 3: Implement `apps/web/src/lib/content/validate-refs.ts` and `apps/web/velite.config.ts`**

`velite.config.ts` points `root: '../../content'`, defines Zod collections (`chapters`, `cases`, `extensions`, `quizzes`, `techRadar`) matching Spec §5.5 verbatim, and calls `validateContentIntegrity()` inside Velite's `complete()` hook — throwing an Error if `!result.ok` so broken content fails the build deterministically.

- [ ] **Step 4: Author the Phase 1 original seed vertical slice in `content/`**

Create 1 complete original Stage 0 chapter (`ch-00-01-first-agent.mdx`), 1 ShopPilot v0.1 case (`case-00-01-shoppilot-v01.yaml`), 3 progressive extension articles (`L1`, `L2`, `L3`), 1 quiz (`quiz-00-01.yaml`), 4 Tech Radar items covering all 4 rings (`adopt`, `trial`, `assess`, `hold`) in `2026-core-radar.yaml`, plus `lab-00-03-replay.json` and `lab-00-03-scenario.json` (ShopPilot v0.1 ReAct order-lookup lab).

- [ ] **Step 5: Run Vitest and Velite build check**

Run: `pnpm --filter @agentcraft/web test tests/content-refs.test.ts` and `pnpm --filter @agentcraft/web exec velite build`
Expected: PASS; Velite generates `.velite/` typed index with zero integrity errors.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/lib/content apps/web/velite.config.ts apps/web/tests/content-refs.test.ts content/
git commit -m "feat(content): add Velite Zod schema with cross-ref integrity checks and seed slice"
```

---

### Task 4: Public LLM Proxy Security Policy & Rate Limiter

**Files:**
- Create: `apps/web/src/lib/proxy/policy.ts`
- Create: `apps/web/src/lib/proxy/rate-limit.ts`
- Test: `apps/web/tests/proxy-policy.test.ts`, `apps/web/tests/rate-limit.test.ts`

**Interfaces:**
- Consumes: Spec §5.6 security constraints.
- Produces:
  - `ALLOWED_PUBLIC_PROVIDERS`: map of `'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter'` to hardcoded official HTTPS base URLs (`api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com`, `api.deepseek.com`, `openrouter.ai`).
  - `MAX_PROXY_PAYLOAD_BYTES = 2 * 1024 * 1024`
  - `resolveUpstreamTarget(input: { provider: string; baseUrl?: string }, env: ProxyEnv): { ok: true; url: string; provider: string } | { ok: false; status: 400 | 403; reason: string }`
  - `redactSensitive(text: string): string` (strips `sk-*`, `Bearer *`, `x-api-key` values before any logging/error output)
  - `createRateLimiter(env: { upstashUrl?: string; upstashToken?: string; maxRequests?: number; windowMs?: number }): { check(ip: string): Promise<{ allowed: boolean; remaining: number; resetMs: number }> }`

- [ ] **Step 1: Write failing tests pinning Review Focus #1 (SSRF, host spoofing, TLS downgrade, local isolation, payload cap & key redaction)**

```ts
// apps/web/tests/proxy-policy.test.ts
import { describe, expect, it } from 'vitest';
import { MAX_PROXY_PAYLOAD_BYTES, redactSensitive, resolveUpstreamTarget } from '../src/lib/proxy/policy';

describe('resolveUpstreamTarget', () => {
  const publicEnv = { deployMode: 'public' as const, allowLocalLlm: false };

  it('allows hardcoded official public providers', () => {
    const res = resolveUpstreamTarget({ provider: 'openai' }, publicEnv);
    expect(res).toEqual({ ok: true, provider: 'openai', url: 'https://api.openai.com/v1/chat/completions' });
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

  it('allows localhost ollama only when DEPLOY_MODE=local AND ALLOW_LOCAL_LLM=true', () => {
    const denied = resolveUpstreamTarget({ provider: 'ollama' }, { deployMode: 'local', allowLocalLlm: false });
    expect(denied.ok).toBe(false);
    const allowed = resolveUpstreamTarget({ provider: 'ollama' }, { deployMode: 'local', allowLocalLlm: true });
    expect(allowed).toEqual({ ok: true, provider: 'ollama', url: 'http://localhost:11434/v1/chat/completions' });
  });

  it('pins 2MB payload limit and redacts API keys from error messages', () => {
    expect(MAX_PROXY_PAYLOAD_BYTES).toBe(2 * 1024 * 1024);
    expect(redactSensitive('Upstream failed with Bearer sk-proj-secret123456')).not.toContain('sk-proj-secret123456');
  });
});
```

```ts
// apps/web/tests/rate-limit.test.ts
import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../src/lib/proxy/rate-limit';

describe('createRateLimiter (in-memory fallback)', () => {
  it('enforces per-IP sliding window limit and blocks excess requests', async () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60_000 });
    expect((await limiter.check('1.2.3.4')).allowed).toBe(true);
    expect((await limiter.check('1.2.3.4')).allowed).toBe(true);
    expect((await limiter.check('1.2.3.4')).allowed).toBe(false);
    expect((await limiter.check('5.6.7.8')).allowed).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/proxy-policy.test.ts tests/rate-limit.test.ts`
Expected: FAIL with missing modules.

- [ ] **Step 3: Implement `policy.ts` and `rate-limit.ts`**

`policy.ts`: In `public` mode, ignore/reject any caller-provided `baseUrl` override (if `baseUrl` is supplied and differs from the hardcoded endpoint, return `{ ok: false, status: 403 }`). Never construct URLs via string concatenation with untrusted hosts.
`rate-limit.ts`: Uses `@upstash/ratelimit` sliding window when both `upstashUrl` and `upstashToken` are provided; otherwise uses a bounded in-memory sliding-window map.

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @agentcraft/web test tests/proxy-policy.test.ts tests/rate-limit.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/proxy/policy.ts apps/web/src/lib/proxy/rate-limit.ts apps/web/tests/proxy-policy.test.ts apps/web/tests/rate-limit.test.ts
git commit -m "feat(proxy): add strict public allowlist, SSRF guard, and sliding-window rate limiter"
```

---

### Task 5: Anthropic SSE Adapter & Stateless `/api/llm-proxy` Route Handler

**Files:**
- Create: `apps/web/src/lib/proxy/anthropic-adapter.ts`
- Create: `apps/web/src/app/api/llm-proxy/route.ts`
- Test: `apps/web/tests/anthropic-adapter.test.ts`, `apps/web/tests/llm-proxy-route.test.ts`

**Interfaces:**
- Consumes: `resolveUpstreamTarget`, `MAX_PROXY_PAYLOAD_BYTES`, `redactSensitive`, `createRateLimiter` (Task 4).
- Produces:
  - `toAnthropicRequest(openAiBody: Record<string, unknown>): Record<string, unknown>`
  - `transformAnthropicSseToOpenAi(stream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array>`
  - `POST(req: Request): Promise<Response>` at `/api/llm-proxy` (accepts header `x-llm-api-key`, `x-llm-provider`, optional `x-llm-base-url`, streams OpenAI-compatible SSE, never logs headers or bodies).

- [ ] **Step 1: Write failing tests pinning Review Focus #3 (fragmented SSE + interleaved thinking/text/tool_use) and zero-leak proxy behavior**

```ts
// apps/web/tests/anthropic-adapter.test.ts
import { describe, expect, it } from 'vitest';
import { toAnthropicRequest, transformAnthropicSseToOpenAi } from '../src/lib/proxy/anthropic-adapter';

describe('anthropic-adapter', () => {
  it('converts OpenAI messages + tools into Anthropic Messages payload', () => {
    const out = toAnthropicRequest({
      model: 'claude-sonnet-4-5',
      messages: [
        { role: 'system', content: 'Be helpful.' },
        { role: 'user', content: 'Check ORD-1' },
      ],
      tools: [{ type: 'function', function: { name: 'get_order', description: 'Lookup', parameters: { type: 'object' } } }],
      stream: true,
    });
    expect(out.system).toBe('Be helpful.');
    expect(out.messages).toEqual([{ role: 'user', content: 'Check ORD-1' }]);
    expect((out.tools as any[])[0].name).toBe('get_order');
  });

  it('handles fragmented SSE chunks with thinking_delta, text_delta, input_json_delta, and cache usage', async () => {
    const rawSse = [
      'event: message_start\ndata: {"type":"message_start","message":{"id":"msg_1","model":"claude-sonnet","usage":{"input_tokens":100,"cache_read_input_tokens":80}}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"Check "}}\n\n',
      'event: content_block_start\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_1","name":"get_order"}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"id\\":\\"1\\"}"}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":2,"delta":{"type":"text_delta","text":"Done"}}\n\n',
      'event: message_stop\ndata: {"type":"message_stop"}\n\n',
    ].join('');

    // Split arbitrarily into tiny 17-byte chunks to simulate TCP fragmentation
    const encoder = new TextEncoder();
    const bytes = encoder.encode(rawSse);
    const fragmented = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.length; i += 17) c.enqueue(bytes.slice(i, i + 17));
        c.close();
      },
    });

    const outStream = transformAnthropicSseToOpenAi(fragmented);
    const text = await new Response(outStream).text();
    expect(text).toContain('"reasoning_content":"Check "');
    expect(text).toContain('"name":"get_order"');
    expect(text).toContain('\\"id\\":\\"1\\"');
    expect(text).toContain('"content":"Done"');
    expect(text).toContain('"cached_tokens":80');
    expect(text).toContain('data: [DONE]');
  });
});
```

```ts
// apps/web/tests/llm-proxy-route.test.ts
import { describe, expect, it, vi } from 'vitest';
import { handleProxyRequest } from '../src/app/api/llm-proxy/route';

describe('handleProxyRequest', () => {
  it('rejects oversized payload (>2MB) with 413 and spoofed public custom baseUrl with 403 without calling fetch', async () => {
    const fetchSpy = vi.fn();
    const res403 = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: { 'x-llm-provider': 'custom', 'x-llm-base-url': 'https://evil.com/v1', 'x-llm-api-key': 'sk-secret' },
        body: JSON.stringify({ model: 'x', messages: [] }),
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(res403.status).toBe(403);
    expect(await res403.text()).not.toContain('sk-secret');
    expect(fetchSpy).not.toHaveBeenCalled();

    const bigBody = 'a'.repeat(2 * 1024 * 1024 + 10);
    const res413 = await handleProxyRequest(
      new Request('https://agentcraft.dev/api/llm-proxy', {
        method: 'POST',
        headers: { 'x-llm-provider': 'openai', 'x-llm-api-key': 'sk-secret', 'content-length': String(bigBody.length) },
        body: bigBody,
      }),
      { fetchImpl: fetchSpy, deployMode: 'public', allowLocalLlm: false }
    );
    expect(res413.status).toBe(413);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/anthropic-adapter.test.ts tests/llm-proxy-route.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `anthropic-adapter.ts` and `apps/web/src/app/api/llm-proxy/route.ts`**

`anthropic-adapter.ts`: Use `TextDecoder('utf-8', { stream: true })` and an explicit line buffer splitting on `\n\n` SSE event boundaries so mid-character UTF-8 or mid-JSON chunks never corrupt.
`route.ts`: Exports testable `handleProxyRequest(req, deps)` and Next.js `POST(req)`. Enforces rate limit → policy allowlist → body byte size check (stream byte counter, not trusting `Content-Length` alone!) → `AbortSignal.timeout(60_000)` → OpenAI passthrough or Anthropic adapter; zero `console.log` of headers or bodies.

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @agentcraft/web test tests/anthropic-adapter.test.ts tests/llm-proxy-route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/proxy/anthropic-adapter.ts apps/web/src/app/api/llm-proxy/route.ts apps/web/tests/anthropic-adapter.test.ts apps/web/tests/llm-proxy-route.test.ts
git commit -m "feat(proxy): implement stateless zero-logging /api/llm-proxy with Anthropic SSE adapter"
```

---

### Task 6: `LabExecutionRunner` Contract & `ReplayRunner`

**Files:**
- Create: `apps/web/src/lib/types/runner.ts`
- Create: `apps/web/src/runners/replay-runner.ts`
- Test: `apps/web/tests/replay-runner.test.ts`

**Interfaces:**
- Consumes: `content/fixtures/lab-00-03-replay.json`
- Produces:
  - Exact TypeScript types from Spec §5.3.4: `LabExecutionMode`, `PyodideLlmBackend`, `LabRunRequest`, `AgentTraceEvent`, `LabExecutionRunner`.
  - `ReplayRunner(fixtureLoader: (labId: string) => Promise<AgentTraceEvent[]>, stepDelayMs?: number)` implementing `LabExecutionRunner` with `mode = 'replay'`, supporting `run()` and `abort(runId)`.

- [ ] **Step 1: Write failing tests (`replay-runner.test.ts`)**

```ts
import { describe, expect, it } from 'vitest';
import { ReplayRunner } from '../src/runners/replay-runner';
import type { AgentTraceEvent } from '../src/lib/types/runner';

describe('ReplayRunner', () => {
  it('streams fixture events in order and terminates with run_complete', async () => {
    const fixture: AgentTraceEvent[] = [
      { eventId: '1', timestampMs: 10, kind: 'llm_request', payload: { turn: 1 } },
      { eventId: '2', timestampMs: 20, kind: 'assertion_result', payload: { name: 'ok', passed: true } },
      { eventId: '3', timestampMs: 30, kind: 'run_complete', payload: { ok: true } },
    ];
    const runner = new ReplayRunner(async () => fixture, 0);
    const seen: string[] = [];
    await runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => seen.push(e.kind)
    );
    expect(seen).toEqual(['llm_request', 'assertion_result', 'run_complete']);
  });

  it('stops emitting remaining events when abort() is called mid-playback', async () => {
    const fixture: AgentTraceEvent[] = Array.from({ length: 10 }, (_, i) => ({
      eventId: String(i), timestampMs: i * 10, kind: 'stdout', payload: { text: String(i) },
    }));
    const runner = new ReplayRunner(async () => fixture, 25);
    const seen: string[] = [];
    await runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => {
        seen.push(e.eventId);
        if (seen.length === 2) void runner.abort('lab-00-03');
      }
    );
    expect(seen.length).toBeLessThan(10);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/replay-runner.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `apps/web/src/lib/types/runner.ts` and `apps/web/src/runners/replay-runner.ts`**

Follow Spec §5.3.4 verbatim for all interface names and property types.

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm --filter @agentcraft/web test tests/replay-runner.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/types/runner.ts apps/web/src/runners/replay-runner.ts apps/web/tests/replay-runner.test.ts
git commit -m "feat(runners): add LabExecutionRunner contract and ReplayRunner"
```

---

### Task 7: `PyodideWorkerRunner` & Isolated Web Worker (with Hard 15s Timeout & SDK Bundling)

**Files:**
- Create: `apps/web/scripts/bundle-sdk.mjs` (copies `labs/packages/agent_lab_sdk/src/agent_lab_sdk/*.py` into `apps/web/public/pyodide-sdk/agent_lab_sdk/` as a JSON manifest so Pyodide mounts it in its virtual FS with zero wheel-build overhead)
- Create: `apps/web/src/workers/pyodide.worker.ts`
- Create: `apps/web/src/runners/pyodide-runner.ts`
- Modify: `apps/web/package.json` (`prebuild` & `predev` invoke `node scripts/bundle-sdk.mjs`)
- Test: `apps/web/tests/pyodide-runner.test.ts`

**Interfaces:**
- Consumes: `LabExecutionRunner`, `LabRunRequest`, `AgentTraceEvent` (Task 6); `agent_lab_sdk` pure-Python modules (Task 2).
- Produces: `PyodideWorkerRunner(workerFactory?: () => WorkerLike)` implementing `LabExecutionRunner` with `mode = 'pyodide'`, defaulting `pyodideBackend = 'simulator'` and `timeoutMs = 15_000`.

- [ ] **Step 1: Write failing tests pinning Review Focus #2 (infinite loop termination & clean respawn) + simulator/live wiring**

```ts
// apps/web/tests/pyodide-runner.test.ts
import { describe, expect, it, vi } from 'vitest';
import { PyodideWorkerRunner, type WorkerLike } from '../src/runners/pyodide-runner';
import type { AgentTraceEvent } from '../src/lib/types/runner';

function createHangingThenHealthyWorkerFactory() {
  let count = 0;
  const terminated: number[] = [];
  const factory = (): WorkerLike => {
    const id = ++count;
    let onmessage: ((ev: { data: any }) => void) | null = null;
    return {
      set onmessage(fn) { onmessage = fn; },
      get onmessage() { return onmessage; },
      onerror: null,
      postMessage(msg: any) {
        if (msg.type === 'run' && id === 1) {
          // Simulates `while True: pass` — never responds
          return;
        }
        if (msg.type === 'run' && id === 2) {
          queueMicrotask(() => {
            onmessage?.({ data: { type: 'event', event: { eventId: 'e1', timestampMs: 1, kind: 'stdout', payload: { text: 'recovered' } } } });
            onmessage?.({ data: { type: 'event', event: { eventId: 'e2', timestampMs: 2, kind: 'run_complete', payload: { ok: true } } } });
          });
        }
      },
      terminate: vi.fn(() => { terminated.push(id); }),
    };
  };
  return { factory, terminated };
}

describe('PyodideWorkerRunner', () => {
  it('terminates hung worker at timeoutMs, emits timeout error event, and succeeds on next run with fresh worker', async () => {
    const { factory, terminated } = createHangingThenHealthyWorkerFactory();
    const runner = new PyodideWorkerRunner(factory);
    const events1: AgentTraceEvent[] = [];

    await runner.run(
      { labId: 'lab-00-03', files: { 'main.py': 'while True: pass' }, entryPoint: 'main.py', mode: 'pyodide', timeoutMs: 40 },
      (e) => events1.push(e)
    );

    expect(terminated).toEqual([1]);
    expect(events1.at(-1)?.kind).toBe('run_complete');
    expect(events1.at(-1)?.payload.ok).toBe(false);
    expect(String(events1.at(-1)?.payload.error)).toContain('timeout');

    const events2: AgentTraceEvent[] = [];
    await runner.run(
      { labId: 'lab-00-03', files: { 'main.py': 'print("recovered")' }, entryPoint: 'main.py', mode: 'pyodide', timeoutMs: 500 },
      (e) => events2.push(e)
    );
    expect(events2.some((e) => e.kind === 'stdout' && e.payload.text === 'recovered')).toBe(true);
    expect(events2.at(-1)?.payload.ok).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/pyodide-runner.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `scripts/bundle-sdk.mjs`, `src/workers/pyodide.worker.ts`, and `src/runners/pyodide-runner.ts`**

Worker protocol details:
- `pyodide.worker.ts`: Lazy-loads Pyodide v0.27+ from CDN (configurable via `NEXT_PUBLIC_PYODIDE_INDEX_URL`), fetches `/pyodide-sdk/manifest.json` and writes `agent_lab_sdk/*.py` into Pyodide FS, redirects `sys.stdout`/`sys.stderr` to `AgentTraceEvent` messages, injects scenario JSON into `agent_lab_sdk` for `simulator` mode, or injects a JS `fetch('/api/llm-proxy', ...)` bridge for `live` mode.
- `pyodide-runner.ts`: Spawns Worker lazily on first `run()` (keeping homepage LCP untouched), starts a `setTimeout` watchdog for `req.timeoutMs || 15_000`, calls `worker.terminate()` & nulls `this.worker` on timeout or `abort()`, and emits a structured `run_complete` error event.

- [ ] **Step 4: Run SDK bundler + Vitest**

Run: `node apps/web/scripts/bundle-sdk.mjs` and `pnpm --filter @agentcraft/web test tests/pyodide-runner.test.ts`
Expected: `apps/web/public/pyodide-sdk/manifest.json` generated; tests PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/scripts/bundle-sdk.mjs apps/web/src/workers/pyodide.worker.ts apps/web/src/runners/pyodide-runner.ts apps/web/tests/pyodide-runner.test.ts apps/web/package.json
git commit -m "feat(pyodide): add isolated PyodideWorkerRunner with 15s hard-termination watchdog and SDK bundler"
```

---

### Task 8: Client-First State Layer (IndexedDB, 7-Dim Skill Radar, Atomic JSON Export/Import & BYOK KeyStore)

**Files:**
- Create: `apps/web/src/store/db.ts`
- Create: `apps/web/src/store/export-import.ts`
- Create: `apps/web/src/store/key-store.ts`
- Test: `apps/web/tests/store-export-import.test.ts`

**Interfaces:**
- Consumes: `dexie`, `zod`, Spec §5.5 & §5.6 persistence rules.
- Produces:
  - `AgentCraftDB` Dexie instance with tables `chapterProgress`, `labSubmissions`, `quizAttempts`, `notesAndBookmarks`.
  - `computeSkillRadar(state: LearnerSnapshot): SkillRadarPoint[]` (7 dimensions: `foundations`, `context_cache`, `memory_rag`, `tools_async`, `coding_harness`, `eval_evolution`, `multi_agent_frontier`, each `0..100`).
  - `exportLearnerBackup(db: AgentCraftDB): Promise<string>` and `importLearnerBackup(db: AgentCraftDB, rawJson: string): Promise<{ ok: true; importedCounts: Record<string, number> } | { ok: false; error: string }>`.
  - `exportNotesAsMarkdown(db: AgentCraftDB): Promise<string>`.
  - `ByokKeyStore`: `saveKey(provider, key, persistToLocalStorage = false)`, `getKey(provider)`, `clearAll()` — strictly defaults to `sessionStorage`.

- [ ] **Step 1: Write failing tests pinning Review Focus #4 (atomic corrupt-JSON rejection) + `sessionStorage` default + 7-dim radar**

```ts
// apps/web/tests/store-export-import.test.ts
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { AgentCraftDB, computeSkillRadar } from '../src/store/db';
import { exportLearnerBackup, exportNotesAsMarkdown, importLearnerBackup } from '../src/store/export-import';
import { createByokKeyStore } from '../src/store/key-store';

describe('Learner persistence & atomic backup import', () => {
  let db: AgentCraftDB;
  beforeEach(async () => {
    db = new AgentCraftDB(`test-${Math.random()}`);
    await db.chapterProgress.put({ chapterId: 'ch-00-01', status: 'completed', lastVisitedAt: '2026-12-06T00:00:00Z' });
  });

  it('round-trips valid backup JSON cleanly', async () => {
    const json = await exportLearnerBackup(db);
    const db2 = new AgentCraftDB(`restore-${Math.random()}`);
    const res = await importLearnerBackup(db2, json);
    expect(res.ok).toBe(true);
    expect(await db2.chapterProgress.get('ch-00-01')).toMatchObject({ status: 'completed' });
  });

  it('rejects malformed or incompatible-version JSON atomically without wiping existing records', async () => {
    const badInputs = ['{not-json', JSON.stringify({ schemaVersion: 999, data: {} }), JSON.stringify({ schemaVersion: 1, data: { chapterProgress: 'wrong' } })];
    for (const raw of badInputs) {
      const res = await importLearnerBackup(db, raw);
      expect(res.ok).toBe(false);
    }
    expect(await db.chapterProgress.get('ch-00-01')).toMatchObject({ status: 'completed' });
  });

  it('stores BYOK keys in sessionStorage by default and never touches localStorage unless opted in', () => {
    const sess = new Map<string, string>();
    const loc = new Map<string, string>();
    const makeStore = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } });
    const ks = createByokKeyStore(makeStore(sess), makeStore(loc));
    ks.saveKey('openai', 'sk-test-123');
    expect(ks.getKey('openai')).toBe('sk-test-123');
    expect(loc.size).toBe(0);
    expect(sess.size).toBe(1);
  });

  it('computes all 7 expert skill radar dimensions bounded 0..100 and exports notes as Markdown', async () => {
    const radar = computeSkillRadar({ chapterProgress: [], labSubmissions: [], quizAttempts: [] });
    expect(radar).toHaveLength(7);
    expect(radar.every((p) => p.score >= 0 && p.score <= 100)).toBe(true);
    await db.notesAndBookmarks.put({ id: 'n1', targetId: 'ch-00-01', title: 'KV Cache Note', markdown: 'Keep prefix static.', updatedAt: '2026-12-06T00:00:00Z' });
    const md = await exportNotesAsMarkdown(db);
    expect(md).toContain('# AgentCraft');
    expect(md).toContain('KV Cache Note');
    expect(md).toContain('Keep prefix static.');
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/store-export-import.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `db.ts`, `export-import.ts`, and `key-store.ts`**

`importLearnerBackup` validates the full payload with Zod BEFORE opening a single Dexie `db.transaction('rw', ...)` so any schema mismatch returns `{ ok: false, error }` without mutating any table.

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm --filter @agentcraft/web test tests/store-export-import.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/store apps/web/tests/store-export-import.test.ts
git commit -m "feat(store): add IndexedDB progress store, 7-dim skill radar, atomic backup, and sessionStorage BYOK store"
```

---

### Task 9: Three-Pane Interactive Workbench & Lab Panel UI

**Files:**
- Create: `apps/web/src/components/workbench/MaturityBadge.tsx`
- Create: `apps/web/src/components/workbench/CSharpAnalogyCard.tsx`
- Create: `apps/web/src/components/workbench/ExtensionHub.tsx`
- Create: `apps/web/src/components/workbench/ByokSettingsDialog.tsx`
- Create: `apps/web/src/components/workbench/LabPanel.tsx`
- Create: `apps/web/src/components/workbench/WorkbenchShell.tsx`
- Test: `apps/web/tests/workbench-ui.test.tsx`

**Interfaces:**
- Consumes: `LabExecutionRunner`, `AgentTraceEvent` (Task 6), `ReplayRunner` (Task 6), `PyodideWorkerRunner` (Task 7), `ByokKeyStore` (Task 8), Velite typed chapter/case/extension models (Task 3).
- Produces: Composable UI components for `/learn/[stage]/[chapter]`:
  - `MaturityBadge({ maturity: 'production' | 'frontier' | 'mixed' })`
  - `CSharpAnalogyCard({ items: CSharpAnalogy[] })`
  - `ExtensionHub({ l1, l2, l3 })` (progressive L1 直觉 / L2 工程 / L3 2026+ 前沿 tabs)
  - `LabPanel({ labId, starterCode, replayRunner, pyodideRunner, onPass })` (CodeMirror 6 editor, `零Key模拟 / 真实模型 / 只读回放` buttons, live event & assertion output panel)
  - `WorkbenchShell({ sidebar, content, labPanel })` (3-pane desktop IDE layout, tabbed mobile layout).

- [ ] **Step 1: Write failing UI tests (`workbench-ui.test.tsx`)**

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExtensionHub } from '../src/components/workbench/ExtensionHub';
import { LabPanel } from '../src/components/workbench/LabPanel';
import { MaturityBadge } from '../src/components/workbench/MaturityBadge';
import type { LabExecutionRunner } from '../src/lib/types/runner';

describe('Workbench components', () => {
  it('renders production vs frontier maturity badges clearly', () => {
    render(<><MaturityBadge maturity="production" /><MaturityBadge maturity="frontier" /></>);
    expect(screen.getByText(/稳态生产规范/)).toBeInTheDocument();
    expect(screen.getByText(/前沿研究探索/)).toBeInTheDocument();
  });

  it('switches progressive L1 -> L2 -> L3 knowledge extension tabs', () => {
    render(
      <ExtensionHub
        l1={[{ id: '1', title: 'Token 直觉', summary: 'L1 body' }]}
        l2={[{ id: '2', title: '模型选型', summary: 'L2 body' }]}
        l3={[{ id: '3', title: 'Bitter Lesson', summary: 'L3 body', maturity: 'frontier' }]}
      />
    );
    expect(screen.getByText('Token 直觉')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /L3/ }));
    expect(screen.getByText('Bitter Lesson')).toBeInTheDocument();
  });

  it('runs zero-Key simulator mode in LabPanel and displays assertion pass result', async () => {
    const fakePyodide: LabExecutionRunner = {
      mode: 'pyodide',
      isAvailable: async () => true,
      abort: async () => {},
      run: async (_req, onEvent) => {
        onEvent({ eventId: '1', timestampMs: 1, kind: 'assertion_result', payload: { name: 'react_loop_passes', passed: true, message: 'OK' } });
        onEvent({ eventId: '2', timestampMs: 2, kind: 'run_complete', payload: { ok: true } });
      },
    };
    const fakeReplay: LabExecutionRunner = { ...fakePyodide, mode: 'replay' };
    render(<LabPanel labId="lab-00-03" starterCode="print('hi')" pyodideRunner={fakePyodide} replayRunner={fakeReplay} />);
    fireEvent.click(screen.getByRole('button', { name: /零Key模拟/ }));
    await waitFor(() => expect(screen.getByText(/react_loop_passes/)).toBeInTheDocument());
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/workbench-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement the 6 workbench components with clean IDE aesthetic (Tailwind v4)**

Keep each component focused (<150 lines), accessible (`role="tab"`, keyboard-navigable), and restrained developer-IDE styling (high-contrast monospace code, crisp borders, dark/light support).

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm --filter @agentcraft/web test tests/workbench-ui.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/workbench apps/web/tests/workbench-ui.test.tsx
git commit -m "feat(ui): build three-pane WorkbenchShell, LabPanel, CSharpAnalogyCard, and 3-tier ExtensionHub"
```

---

### Task 10: Core App Routes (`/`, `/learn/[stage]/[chapter]`, `/tech-radar`, `/progress`) & Phase 1 End-to-End Verification

**Files:**
- Modify: `apps/web/src/app/layout.tsx`, `apps/web/src/app/page.tsx`
- Create: `apps/web/src/app/learn/[stage]/[chapter]/page.tsx`
- Create: `apps/web/src/app/tech-radar/page.tsx`
- Create: `apps/web/src/app/progress/page.tsx`
- Create: `apps/web/public/fixtures/` (sync script or copy from `content/fixtures/` for static replay & scenario fetch)
- Test: `apps/web/tests/routes-smoke.test.tsx`

**Interfaces:**
- Consumes: Velite `#site/content` collections (Task 3), Workbench components (Task 9), Runners (Tasks 6–7), IndexedDB & Skill Radar (Task 8).
- Produces: Complete runnable Next.js web application serving all 4 core routes + `/api/llm-proxy`.

- [ ] **Step 1: Write failing route integration tests (`routes-smoke.test.tsx`)**

Test that:
1. Home page renders the 4 Mastery Levels (`L1 小白破冰`, `L2 工程入门`, `L3 生产架构`, `L4 专家前沿`) and ShopPilot evolution roadmap link to `/learn/stage-00/ch-00-01`.
2. `/tech-radar` renders all 4 radar rings (`adopt`, `trial`, `assess`, `hold`) and filters cards when selecting a ring.
3. `/progress` renders the 7-dimension skill radar summary and JSON export/import controls.

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @agentcraft/web test tests/routes-smoke.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement the 4 routes and fixture copy step in `scripts/bundle-sdk.mjs`**

Ensure Pyodide Worker is NEVER instantiated on `/`, `/tech-radar`, or `/progress` (strictly lazy-loaded inside `LabPanel` when user clicks Run).

- [ ] **Step 4: Run full verification suite (Web tests + Python tests + Production Next.js build)**

Run:
1. `uv --directory labs run pytest -v`
2. `pnpm --filter @agentcraft/web test`
3. `pnpm --filter @agentcraft/web build`
Expected: All unit/integration tests PASS; Velite integrity check PASS; Next.js production build exits 0 with zero TypeScript or lint errors.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app apps/web/scripts/bundle-sdk.mjs apps/web/tests/routes-smoke.test.tsx
git commit -m "feat(app): wire core learning routes, /tech-radar, and /progress with Phase 1 E2E verification"
```
