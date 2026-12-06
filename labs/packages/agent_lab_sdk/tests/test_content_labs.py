from __future__ import annotations

import json
from pathlib import Path
import pytest
from agent_lab_sdk import AgentLabClient, LabAssertions, TraceEmitter

REPO_ROOT = Path(__file__).resolve().parents[4]
VELITE_CHAPTERS = REPO_ROOT / "apps" / "web" / ".velite" / "chapters.json"
FIXTURES_DIR = REPO_ROOT / "content" / "fixtures"


def _load_pyodide_chapters() -> list[dict]:
    if not VELITE_CHAPTERS.exists():
        pytest.skip("Velite chapters.json not built yet; run prepare:assets first.")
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
