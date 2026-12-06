from agent_lab_sdk import LabAssertions, TraceEmitter


def test_assertions_emits_pass_and_fail_events():
    captured = []
    assertions = LabAssertions(TraceEmitter(sink=captured.append))
    assert assertions.check("has_order", True, "found") is True
    assert assertions.check("cache_hit", False, "too low") is False
    assert assertions.summary() == {"passed": 1, "total": 2}
    assert [e["kind"] for e in captured] == ["assertion_result", "assertion_result"]
    assert captured[0]["payload"]["passed"] is True
    assert captured[1]["payload"]["passed"] is False
