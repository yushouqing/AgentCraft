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
def test_every_stage_0_and_1_lab_executes_and_passes_all_assertions(chapter: dict):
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
