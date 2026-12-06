# AgentCraft Phase 2 — Core X-Ray Visualizers + Stage 0 & Stage 1 Full Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with strict TDD and one fresh-context final review.

**Goal:** Deliver the public-beta MVP of AgentCraft: upgrade platform validation/quiz/sorting polish, build 4 interactive X-Ray visualizers (Token/Temperature T1 Simulator, KV Cache Prefix Inspector, ReAct Execution Waterfall, State & Context Diff Viewer), and author 100% original Stage 0 & Stage 1 curriculum (9 chapters, 12 progressive cases incl. ShopPilot v0.1 → v0.2, 9 progressive labs, 2 capstones, and 2 three-tier L1/L2/L3 extension hubs) with automated verification of every Python lab scenario.

**Architecture:** All X-Ray visualizers consume the existing `AgentTraceEvent[]` stream from `LabPanel` via pure, unit-tested derivation helpers (`src/lib/xray/`), rendering interactive tabs (`前缀缓存 X 光 | 执行瀑布树 | 状态/上下文 Diff | 原始轨迹`) alongside the Python editor. Stage 0 `Lab 0.1` mounts a zero-code `TokenTemperatureSimulator` inside the right-hand lab pane (`labKind: 't1_token_sim'`). Every Python lab fixture in `content/fixtures/` is validated both by Velite at build time and by a Python pytest contract suite that executes every chapter's reference Python code against `AgentLabClient(backend="simulator")`.

**Spec:** [2026-12-05-ai-agent-learning-platform-design.md](file:///c:/Users/Software/Gemini%20Project/LLMAgent/docs/superpowers/specs/2026-12-05-ai-agent-learning-platform-design.md)

## Global Constraints
- 100% original teaching prose, diagrams, cases, and fixtures; every chapter satisfies the 5-module template (C# analogy, progressive cases, hands-on lab, L1/L2/L3 extensions, quiz).
- Every Stage 0–1 Python lab MUST run in zero-Key simulator mode with passing assertions AND valid `llm_request`/`llm_response`/`state_snapshot` telemetry driving all X-Ray visualizers.
- Homepage `/` and `/tech-radar` MUST remain Pyodide-free and lightweight.

## Review Focus
1. **Calendar date & duplicate ID validation:** `'2026-02-30'` or duplicate case/extension IDs or `quiz.correctIndex >= options.length` must fail Velite integrity validation.
2. **PrefixCacheInspector edge states:** Empty event stream, single-turn 0% cache hit, multi-turn >90% cache hit, and broken dynamic-timestamp 0% cache hit must never divide by zero or crash.
3. **TraceWaterfall span pairing:** Unclosed `tool_start` (from aborted/timed-out run) or missing `latency_ms` must still render gracefully without `NaN` widths.
4. **StateDiffViewer added/changed/removed keys:** Deep/flat `<agent_status>` and compressed-message snapshots must compute deterministic diffs even on first turn (no prior snapshot).
5. **All Stage 0–1 Python lab fixtures actually execute & pass:** Every chapter's starter/solution Python code must pass automated Python verification against its JSON scenario fixture.

---

## Tasks

- [ ] **Task 1: Platform Hardening (Velite strict checks, sorted grouped sidebar, interactive QuizCard & BYOK hydration)**
  - Upgrade `validate-refs.ts` (real calendar date check, duplicate ID detection, quiz `correctIndex` bounds) + unit tests.
  - Add `QuizCard.tsx` saving quiz score to IndexedDB `quizAttempts`.
  - Hydrate `LabPanel` initial BYOK state from `byokKeyStore`; sort chapters by `(stage, order)` in grouped sidebar.
- [ ] **Task 2: T1 Interactive Token & Temperature Simulator (`TokenTemperatureSimulator.tsx`)**
  - Pure tokenizer + softmax temperature probability math (`src/lib/xray/token-math.ts`) + unit tests.
  - Interactive UI for Stage 0 `Lab 0.1` (live CJK/EN/code token pills, cost estimate, context gauge, Temperature `0.0–1.5` sampling bars).
- [ ] **Task 3: Context & KV Cache Prefix Inspector (`PrefixCacheInspector.tsx`)**
  - Pure derivation (`src/lib/xray/prefix-cache.ts`) turning `llm_request`/`llm_response` events into per-turn segment cached/uncached bars and 1/10 cached cost savings + unit tests.
- [ ] **Task 4: ReAct & Loop Execution Waterfall (`TraceWaterfall.tsx`)**
  - Pure span builder (`src/lib/xray/waterfall.ts`) converting `AgentTraceEvent[]` into latency/token spans (handling unclosed/aborted spans safely) + unit tests + interactive scrubber UI.
- [ ] **Task 5: State & Context Diff Viewer (`StateDiffViewer.tsx`) & X-Ray Tab Integration in `LabPanel`**
  - Pure diff engine (`src/lib/xray/state-diff.ts`) comparing consecutive `state_snapshot` / message counts + unit tests.
  - Wire 4 X-Ray views as crisp tabs inside `LabPanel.tsx` + support `labKind: 't1_token_sim'` in `ChapterWorkbenchPage`.
- [ ] **Task 6: Stage 0 Full Original Content (4 Chapters, 5 Progressive Cases incl. ShopPilot v0.1, 4 Labs + Capstone 0, L1/L2/L3 Extensions & Quizzes)**
- [ ] **Task 7: Stage 1 Full Original Content (5 Chapters, 7 Progressive Cases incl. ShopPilot v0.2, 5 Labs + Capstone 1, L1/L2/L3 Extensions & Quizzes)**
- [ ] **Task 8: Automated End-to-End Lab Verification (`test_content_labs.py`), Full Web/Python Suites, Typecheck, Production Build & Independent Whole-Branch Review**
