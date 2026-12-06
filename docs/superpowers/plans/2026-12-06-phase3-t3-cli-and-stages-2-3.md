# AgentCraft Phase 3 — T3 Offline Verification Loop + Stage 2 & Stage 3 Full Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans with strict TDD and one fresh-context whole-branch review at the end.

**Goal:** Build the T3 offline verification loop (`agent-lab verify` CLI issuing SHA-256-verified JSON progress receipts, lean `.devcontainer`, Stage 2–3 T3 Python production lab suites, and Web UI Receipt Importer integrated into `/progress` and `t3_cli` chapters) and deliver 100% original Stage 2 (Memory & Hybrid RAG: 5 chapters, 7 cases, 5 labs + Capstone 2) and Stage 3 (Tools, MCP & Async Event-Driven Architecture: 4 chapters, 6 cases, 4 labs + Capstone 3) curriculum.

**Architecture:** `agent_lab_sdk.receipts` computes canonical SHA-256 digests (`schemaVersion: 1`, `labId`, `passed`, `total`, `testNames`, `verifiedAt`) identically to `apps/web/src/lib/receipt/verify-receipt.ts`. `labs/packages/lab_cli` executes `pytest` offline on registered Stage 2–3 T3 lab directories and outputs receipt JSON; the public web app imports receipts into IndexedDB (`verifiedVia: 'cli_receipt'`) without touching `http://127.0.0.1` (zero mixed-content breakage on public HTTPS).

**Spec:** [2026-12-05-ai-agent-learning-platform-design.md](file:///c:/Users/Software/Gemini%20Project/LLMAgent/docs/superpowers/specs/2026-12-05-ai-agent-learning-platform-design.md)

## Review Focus
1. **Cross-language SHA-256 canonicalization:** Python `receipts.py` and TypeScript `verify-receipt.ts` MUST compute identical SHA-256 digests for the same receipt payload (deterministic key ordering & UTF-8 encoding) and reject tampered `passed`/`total`/`labId` fields.
2. **T3 CLI exit codes & offline determinism:** `agent-lab verify <unknown>` or failing tests MUST exit non-zero and NOT emit a valid passing receipt.
3. **Velite `t3_cli` chapter validation:** `labKind: 't3_cli'` chapters require `labIds.length >= 1` and matching T3 lab directory / CLI command metadata (not requiring browser replay/scenario JSON unless also offering preview).
4. **All Stage 2–3 Pyodide labs & T3 labs actually execute & pass:** Every Stage 2–3 Pyodide lab passes `test_content_labs.py` (including BYOK tool-call pairing invariant) AND every Stage 2–3 T3 lab passes `pytest` & `agent-lab verify` offline.

---

## Tasks
- [ ] **Task 1:** Add `agent_lab_sdk.receipts` + `labs/packages/lab_cli` (`agent-lab verify` / `list`) with TDD unit tests.
- [ ] **Task 2:** Build Stage 2 & Stage 3 T3 Python Labs (`labs/stage_02_memory_rag`, `labs/stage_03_tools_mcp_async`) + lean `.devcontainer/devcontainer.json` + offline `pytest` verification.
- [ ] **Task 3:** Build Web Receipt Verifier (`verify-receipt.ts`), `ReceiptImporterCard.tsx`, wire into `/progress` & `t3_cli` chapter workbench, and extend Velite schema for `labKind: 't3_cli'`.
- [ ] **Task 4:** Author Stage 2 Full Original Content (5 Chapters `ch-02-01..05`, 7 Progressive Cases incl. ShopPilot v0.3a–c, 5 Labs + Capstone 2, L1/L2/L3 Extensions & 5 Quizzes).
- [ ] **Task 5:** Author Stage 3 Full Original Content (4 Chapters `ch-03-01..04`, 6 Progressive Cases incl. ShopPilot v0.4a–d, 4 Labs + Capstone 3, L1/L2/L3 Extensions & 4 Quizzes).
- [ ] **Task 6:** Full E2E Verification (`prepare:assets`, Python `pytest` all Stage 0–3 labs + CLI, Web `vitest`, `tsc --noEmit`, `next build` all 18 SSG routes) & Independent Whole-Branch Review.
