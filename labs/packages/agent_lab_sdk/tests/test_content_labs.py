from __future__ import annotations

import json
import re
from pathlib import Path
import pytest
from agent_lab_sdk import AgentLabClient, LabAssertions, TraceEmitter

REPO_ROOT = Path(__file__).resolve().parents[4]
VELITE_DIR = REPO_ROOT / "apps" / "web" / ".velite"
VELITE_CHAPTERS = VELITE_DIR / "chapters.json"
VELITE_EXTENSIONS = VELITE_DIR / "extensions.json"
VELITE_QUIZZES = VELITE_DIR / "quizzes.json"
FIXTURES_DIR = REPO_ROOT / "content" / "fixtures"

_CODE_BLOCK_RE = re.compile(r"<(?:pre|code)\b[^>]*>.*?</(?:pre|code)>", re.DOTALL | re.IGNORECASE)
_RAW_LATEX_RE = re.compile(r"(?<!\\)\$[A-Za-z\\][^$\n]{1,60}\$")


def _load_pyodide_chapters() -> list[dict]:
    if not VELITE_CHAPTERS.exists():
        return []
    chapters = json.loads(VELITE_CHAPTERS.read_text(encoding="utf-8"))
    return [c for c in chapters if c.get("labKind") == "pyodide" and c.get("starterCode")]


@pytest.mark.parametrize(
    "chapter",
    _load_pyodide_chapters(),
    ids=lambda c: c["id"],
)
def test_every_pyodide_content_lab_executes_and_passes_all_assertions(chapter: dict):
    lab_id = chapter["labIds"][0]
    scenario_path = FIXTURES_DIR / f"{lab_id}-scenario.json"
    assert scenario_path.exists(), f"Missing scenario fixture for {lab_id}"
    scenario = json.loads(scenario_path.read_text(encoding="utf-8"))

    emitter = TraceEmitter()
    assertions = LabAssertions(emitter)
    client = AgentLabClient(backend="simulator", scenario=scenario, emitter=emitter)

    ns = {"__name__": "__main__", "client": client, "assertions": assertions, "emitter": emitter}
    exec(compile(chapter["starterCode"], f"{lab_id}.py", "exec"), ns)
    assert callable(ns.get("run_lab")), f"{chapter['id']} starterCode must define run_lab(client, assertions, emitter)"
    ns["run_lab"](client, assertions, emitter)

    summary = assertions.summary()
    assert summary["total"] > 0, f"{chapter['id']} emitted zero assertions"
    assert summary["passed"] == summary["total"], (
        f"{chapter['id']} failed assertions: "
        f"{[e['payload'] for e in emitter.events if e['kind'] == 'assertion_result' and not e['payload']['passed']]}"
    )

    # Live BYOK protocol invariant: every role="tool" message must have a matching prior assistant tool_calls id
    for ev in emitter.events:
        if ev["kind"] != "llm_request":
            continue
        seen_call_ids: set[str] = set()
        for msg in ev["payload"].get("messages", []):
            if msg.get("role") == "assistant":
                for tc in msg.get("tool_calls") or []:
                    if tc.get("id"):
                        seen_call_ids.add(tc["id"])
            elif msg.get("role") == "tool":
                tid = msg.get("tool_call_id")
                assert tid in seen_call_ids, (
                    f"{chapter['id']} sent orphan role='tool' (tool_call_id={tid}) without prior assistant tool_calls"
                )


def test_all_chapters_and_extensions_have_clean_rendered_html_and_depth():
    if not VELITE_CHAPTERS.exists():
        pytest.skip("Velite chapters.json not built yet; run prepare:assets first.")

    chapters = json.loads(VELITE_CHAPTERS.read_text(encoding="utf-8"))
    extensions = json.loads(VELITE_EXTENSIONS.read_text(encoding="utf-8"))

    assert len(chapters) == 31, f"Expected 31 chapters, got {len(chapters)}"
    assert len(extensions) == 21, f"Expected 21 extensions, got {len(extensions)}"

    for ch in chapters:
        html = ch.get("body", "")
        assert len(html) >= 1400, (
            f"Chapter {ch['id']} rendered HTML is too thin ({len(html)} chars < 1400)"
        )
        prose_only = _CODE_BLOCK_RE.sub("", html)
        assert "**" not in prose_only, f"Chapter {ch['id']} contains unrendered raw '**' in prose HTML"
        assert not _RAW_LATEX_RE.search(prose_only), f"Chapter {ch['id']} contains unrendered raw LaTeX in prose HTML"
        assert "file:///" not in html, f"Chapter {ch['id']} contains local file:/// link in public HTML"
        assert "&amp;#x" not in html and "&amp;#3" not in html, (
            f"Chapter {ch['id']} contains double-escaped HTML entities in highlighted code block"
        )
        assert len(ch.get("labIds") or []) >= 1, f"Chapter {ch['id']} must declare at least 1 labId"
        refs = ch.get("references") or []
        assert any(str(r.get("url", "")).startswith("https://") for r in refs), (
            f"Chapter {ch['id']} must include at least one clickable https:// reference URL"
        )

    for ext in extensions:
        html = ext.get("body", "")
        assert len(html) >= 900, (
            f"Extension {ext['id']} rendered HTML is too thin ({len(html)} chars < 900)"
        )
        prose_only = _CODE_BLOCK_RE.sub("", html)
        assert "**" not in prose_only, f"Extension {ext['id']} contains unrendered raw '**' in prose HTML"
        assert not _RAW_LATEX_RE.search(prose_only), f"Extension {ext['id']} contains unrendered raw LaTeX in prose HTML"
        assert "file:///" not in html, f"Extension {ext['id']} contains local file:/// link in public HTML"

    # Confirm build-time syntax highlighting runs across chapters containing programming code blocks
    highlighted_chapters = [c["id"] for c in chapters if 'class="tok-' in c.get("body", "")]
    assert len(highlighted_chapters) >= 5, (
        f"Expected >= 5 chapters with build-time syntax highlighting, got {len(highlighted_chapters)}"
    )
    highlighted_extensions = [e["id"] for e in extensions if 'class="tok-' in e.get("body", "")]
    assert len(highlighted_extensions) >= 1, "Expected syntax highlighting in extension code blocks too"


@pytest.mark.parametrize(
    "chapter",
    _load_pyodide_chapters(),
    ids=lambda c: c["id"],
)
def test_every_pyodide_challenge_code_starts_red_until_learner_solves_todos(chapter: dict):
    challenge_code = chapter.get("challengeCode") or ""
    hints = chapter.get("challengeHints") or []
    assert challenge_code.strip(), f"{chapter['id']} is missing challengeCode TODO exercise"
    assert len(hints) >= 2, f"{chapter['id']} should provide at least 2 progressive challengeHints"

    lab_id = chapter["labIds"][0]
    scenario = json.loads((FIXTURES_DIR / f"{lab_id}-scenario.json").read_text(encoding="utf-8"))

    emitter = TraceEmitter()
    assertions = LabAssertions(emitter)
    client = AgentLabClient(backend="simulator", scenario=scenario, emitter=emitter)

    ns = {"__name__": "__main__", "client": client, "assertions": assertions, "emitter": emitter}
    compiled = compile(challenge_code, f"{lab_id}_challenge.py", "exec")
    raised = False
    try:
        exec(compiled, ns)
        ns["run_lab"](client, assertions, emitter)
    except Exception:
        raised = True

    summary = assertions.summary()
    assert raised or summary["passed"] < summary["total"], (
        f"{chapter['id']} challengeCode passed 100% out-of-the-box without learner coding!"
    )


def test_all_31_quizzes_have_at_least_3_valid_questions():
    if not VELITE_QUIZZES.exists():
        pytest.skip("Velite quizzes.json not built yet; run prepare:assets first.")

    quizzes = json.loads(VELITE_QUIZZES.read_text(encoding="utf-8"))
    assert len(quizzes) == 31, f"Expected 31 quizzes, got {len(quizzes)}"

    total_questions = 0
    index_counts = {0: 0, 1: 0, 2: 0}
    longest_is_correct = 0

    for quiz in quizzes:
        questions = quiz.get("questions") or []
        assert len(questions) >= 3, (
            f"Quiz {quiz['id']} should have at least 3 progressive questions, got {len(questions)}"
        )
        total_questions += len(questions)
        for q in questions:
            opts = q.get("options") or []
            idx = q.get("correctIndex")
            assert len(opts) >= 2, f"Quiz {quiz['id']} question {q.get('id')} has < 2 options"
            assert isinstance(idx, int) and 0 <= idx < len(opts), (
                f"Quiz {quiz['id']} question {q.get('id')} has invalid correctIndex={idx}"
            )
            assert q.get("prompt") and q.get("explanation"), (
                f"Quiz {quiz['id']} question {q.get('id')} missing prompt or explanation"
            )
            if idx in index_counts:
                index_counts[idx] += 1
            max_len = max(len(o) for o in opts)
            if len(opts[idx]) == max_len:
                longest_is_correct += 1

    assert total_questions >= 93, f"Expected at least 93 total quiz questions, got {total_questions}"
    for pos, cnt in index_counts.items():
        assert cnt >= 25, (
            f"Quiz correctIndex={pos} is imbalanced ({cnt} < 25); distribution={index_counts}"
        )
    longest_ratio = longest_is_correct / total_questions
    assert longest_ratio <= 0.50, (
        f"Quiz length bias too high: {longest_is_correct}/{total_questions} ({longest_ratio:.1%}) have longest option as correct"
    )


def test_all_45_cases_have_code_diffs_and_metrics():
    cases_path = VELITE_DIR / "cases.json"
    if not cases_path.exists():
        pytest.skip("Velite cases.json not built yet; run prepare:assets first.")
    cases = json.loads(cases_path.read_text(encoding="utf-8"))
    assert len(cases) == 45, f"Expected 45 total cases, got {len(cases)}"
    sp_cases = [c for c in cases if c.get("isShopPilot")]
    assert len(sp_cases) >= 25, f"Expected at least 25 ShopPilot cases, got {len(sp_cases)}"
    for cs in cases:
        cid = cs["id"]
        assert cs.get("antiPatternCode") and cs.get("fixedCode"), (
            f"Case {cid} missing antiPatternCode or fixedCode"
        )
        assert cs.get("antiPatternHtml") and cs.get("fixedHtml"), (
            f"Case {cid} missing build-time highlighted HTML"
        )
        assert len(cs.get("impactMetrics") or []) >= 2, (
            f"Case {cid} must define at least 2 quantified impactMetrics"
        )


def test_beginner_friendly_glossary_covers_core_acronyms_with_plain_explanations():
    glossary_path = VELITE_DIR / "glossary.json"
    if not glossary_path.exists():
        pytest.skip("Velite glossary.json not built yet; run prepare:assets first.")
    bundles = json.loads(glossary_path.read_text(encoding="utf-8"))
    chapters = json.loads(VELITE_CHAPTERS.read_text(encoding="utf-8"))
    chapter_ids = {c["id"] for c in chapters}
    assert bundles, "Expected non-empty glossary bundle"
    terms = bundles[0]["terms"]
    assert len(terms) >= 50, f"Expected >= 50 glossary terms, got {len(terms)}"

    ids = set()
    for t in terms:
        assert t["id"] not in ids, f"Duplicate glossary id: {t['id']}"
        ids.add(t["id"])
        assert len(t["plainExplain"]) >= 25, f"Glossary {t['id']} plainExplain too short"
        assert len(t["csharpAnalogy"]) >= 12, f"Glossary {t['id']} csharpAnalogy too short"
        assert len(t["pitfall"]) >= 12, f"Glossary {t['id']} pitfall too short"
        assert t["chapterId"] in chapter_ids, f"Glossary {t['id']} points to unknown chapter {t['chapterId']}"

    required_ids = {
        "token", "react-loop", "kv-cache", "prompt-injection", "rag", "rrf",
        "wal", "mcp", "sidecar", "shell-ast", "mcnemar", "tcb", "vfs", "a2a", "rlvr", "byok",
    }
    missing = required_ids - ids
    assert not missing, f"Missing core beginner glossary terms: {sorted(missing)}"


def test_all_11_t3_browser_micro_challenges_start_red_and_pass_with_starter():
    ts_path = REPO_ROOT / "apps" / "web" / "src" / "lib" / "content" / "t3-browser-challenges.ts"
    raw = ts_path.read_text(encoding="utf-8")
    pattern = re.compile(
        r"'(lab-\d{2}-\d{2})':\s*\{[\s\S]*?starterCode:\s*`([\s\S]*?)`,\s*challengeCode:\s*`([\s\S]*?)`,",
        re.MULTILINE,
    )
    matches = pattern.findall(raw)
    assert len(matches) == 11, f"Expected 11 T3 browser micro-challenges, found {len(matches)}"

    for lab_id, starter_raw, challenge_raw in matches:
        # Unescape JS template-literal \\ sequences into Python source
        starter = starter_raw.replace("\\\\", "\\").replace("\\'", "'")
        challenge = challenge_raw.replace("\\\\", "\\").replace("\\'", "'")

        # 1. Starter solution must pass 100% of assertions
        emitter = TraceEmitter()
        assertions = LabAssertions(emitter)
        client = AgentLabClient(backend="simulator", scenario={}, emitter=emitter)
        ns = {"__name__": "__main__", "client": client, "assertions": assertions, "emitter": emitter}
        exec(compile(starter, f"{lab_id}-starter.py", "exec"), ns)
        ns["run_lab"](client, assertions, emitter)
        results = [e for e in emitter.events if e["kind"] == "assertion_result"]
        assert len(results) >= 1, f"{lab_id} starterCode emitted no assertions"
        assert all(e["payload"]["passed"] for e in results), (
            f"{lab_id} starterCode failed assertions: {results}"
        )

        # 2. Challenge code must start red (at least 1 failed assertion or exception)
        c_emitter = TraceEmitter()
        c_assertions = LabAssertions(c_emitter)
        c_client = AgentLabClient(backend="simulator", scenario={}, emitter=c_emitter)
        c_ns = {"__name__": "__main__", "client": c_client, "assertions": c_assertions, "emitter": c_emitter}
        raised = False
        try:
            exec(compile(challenge, f"{lab_id}-challenge.py", "exec"), c_ns)
            c_ns["run_lab"](c_client, c_assertions, c_emitter)
        except Exception:
            raised = True
        c_results = [e for e in c_emitter.events if e["kind"] == "assertion_result"]
        assert raised or any(not e["payload"]["passed"] for e in c_results), (
            f"{lab_id} challengeCode unexpectedly passed without solving TODOs!"
        )


def test_drills_bundle_has_7_incidents_and_7_adrs_with_plain_summaries():
    drills_path = VELITE_DIR / "drills.json"
    if not drills_path.exists():
        pytest.skip("Velite drills.json not built yet; run prepare:assets first.")
    bundles = json.loads(drills_path.read_text(encoding="utf-8"))
    chapters = json.loads(VELITE_CHAPTERS.read_text(encoding="utf-8"))
    chapter_ids = {c["id"] for c in chapters}
    assert bundles, "Expected non-empty drills bundle"
    incidents = bundles[0]["incidents"]
    adrs = bundles[0]["adrs"]
    assert len(incidents) == 7, f"Expected 7 On-Call incidents, got {len(incidents)}"
    assert len(adrs) == 7, f"Expected 7 ADR drills, got {len(adrs)}"

    inc_pos = {0: 0, 1: 0, 2: 0}
    for inc in incidents:
        assert inc["chapterId"] in chapter_ids
        assert "大白话" in inc["plainSummary"]
        assert 0 <= inc["correctIndex"] < len(inc["options"])
        inc_pos[inc["correctIndex"]] += 1
    assert all(v >= 2 for v in inc_pos.values()), f"Incident answer positions imbalanced: {inc_pos}"

    adr_pos = {0: 0, 1: 0, 2: 0}
    for adr in adrs:
        assert adr["chapterId"] in chapter_ids
        assert "大白话" in adr["plainSummary"]
        rec_indices = [i for i, o in enumerate(adr["options"]) if o["recommended"]]
        assert len(rec_indices) == 1, f"ADR {adr['id']} must have exactly 1 recommended option"
        adr_pos[rec_indices[0]] += 1
    assert all(v >= 2 for v in adr_pos.values()), f"ADR recommended positions imbalanced: {adr_pos}"


def test_bilingual_patterns_cover_all_31_chapters():
    if not VELITE_CHAPTERS.exists():
        pytest.skip("Velite chapters.json not built yet; run prepare:assets first.")
    chapters = json.loads(VELITE_CHAPTERS.read_text(encoding="utf-8"))
    expected_ids = {c["id"] for c in chapters}
    ts_path = REPO_ROOT / "apps" / "web" / "src" / "lib" / "content" / "bilingual-patterns.ts"
    raw = ts_path.read_text(encoding="utf-8")
    covered = set(re.findall(r"chapterId:\s*'(ch-\d{2}-\d{2})'", raw))
    missing = expected_ids - covered
    assert not missing, f"bilingual-patterns.ts missing chapters: {sorted(missing)}"


def test_static_search_index_is_emitted_with_all_five_kinds():
    idx_path = REPO_ROOT / "apps" / "web" / "public" / "search-index.json"
    if not idx_path.exists():
        pytest.skip("public/search-index.json not built yet; run prepare:assets first.")
    items = json.loads(idx_path.read_text(encoding="utf-8"))
    assert len(items) >= 150, f"Expected >= 150 search index items, got {len(items)}"
    kinds = {it.get("kind") for it in items}
    assert kinds == {"chapter", "case", "extension", "radar", "glossary"}, f"Unexpected kinds: {kinds}"





