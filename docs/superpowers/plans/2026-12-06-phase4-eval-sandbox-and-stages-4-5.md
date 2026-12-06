# AgentCraft Phase 4 — Eval Statistical Sandbox + Stage 4 & Stage 5 Full Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans with strict TDD and one fresh-context whole-branch review at the end.

**Goal:** Build the interactive **Eval & Statistical Significance Sandbox** (`Pass@k` vs `Pass^k`, exact two-sided paired McNemar test, multiple-comparisons FWER trap, and budget-capability curve inversion), register 5 new offline-verifiable T3 Python production labs for Stage 4 & Stage 5, and deliver 100% original **Stage 4** (Coding Agent & Production Harness Engineering: 4 chapters, 7 cases, 4 labs + Capstone 4) and **Stage 5** (Scientific Evaluation, OpenTelemetry & Controlled Dual-Loop Evolution: 4 chapters, 6 cases, 4 labs + Capstone 5) curriculum.

**Spec:** [2026-12-05-ai-agent-learning-platform-design.md](file:///c:/Users/Software/Gemini%20Project/LLMAgent/docs/superpowers/specs/2026-12-05-ai-agent-learning-platform-design.md)

## Review Focus
1. **Statistical exactness (`eval-stats.ts`):** Exact two-sided binomial McNemar p-value must handle edge cases (`b=0, c=0`, large `b+c` without float overflow via log-gamma/log-factorial, `p` clamped `[0,1]`, `k >= 1`), and FWER `1 - (1 - alpha)^m` must match `m=6, alpha=0.05 -> ~26.49%`.
2. **Shell AST & TCB security guards (`stage_04` / `stage_05` T3 labs):** Shell semantic analyzer must block compound commands, subshells, `find -exec`, `curl -o`, `python -c`, pipe-to-shell, and workspace escape; Dual-Loop Evolution TCB guard must strictly reject any patch touching verifier/grader/safety-policy paths (including `..` traversal or backslash normalization).
3. **All Stage 4–5 Pyodide labs & T3 labs actually execute & pass:** `lab-04-02` & `lab-05-02` pass `test_content_labs.py` (with BYOK protocol pairing), and all 5 new T3 labs (`lab-04-01`, `lab-04-03`, `lab-04-04`, `lab-05-03`, `lab-05-04`) pass `pytest` & `agent-lab verify` offline.
4. **Velite & Next.js SSG completeness:** `labKind: 't1_eval_sandbox'` validates cleanly in Velite & `validate-refs.ts`, and `next build` statically generates all 26 Stage 0–5 chapter routes with zero webpack/TS errors.

## Tasks
- [ ] **Task 1:** Build `eval-stats.ts` + `EvalStatsSandbox.tsx` with TDD tests, wire `t1_eval_sandbox` into Velite, `validate-refs.ts`, and `ChapterWorkbenchPage`.
- [ ] **Task 2:** Build 5 Stage 4–5 T3 Python production lab modules + pytest suites and register in `lab_cli`.
- [ ] **Task 3:** Author Stage 4 Full Original Content (4 Chapters `ch-04-01..04`, 7 Cases, 3 Extensions, 4 Quizzes, `lab-04-02` Pyodide fixtures).
- [ ] **Task 4:** Author Stage 5 Full Original Content (4 Chapters `ch-05-01..04`, 6 Cases, 3 Extensions, 4 Quizzes, `lab-05-02` Pyodide fixtures).
- [ ] **Task 5:** Full E2E Verification (`prepare:assets`, Python `pytest`, all 9 T3 CLI verifications, Web `vitest`, `tsc --noEmit`, `next build` all 26 SSG chapter routes) + Fresh-Context Whole-Branch Code Review + Merge to `main`.
