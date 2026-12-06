import json
from agent_lab_sdk import AgentLabClient, TraceEmitter


def test_client_emits_llm_request_and_response_events(tmp_path):
    captured = []
    emitter = TraceEmitter(sink=captured.append)
    client = AgentLabClient(
        backend="simulator",
        scenario={"rules": [], "fallback": {"content": "ok"}},
        emitter=emitter,
    )
    out = client.chat_completions([{"role": "user", "content": "ping"}])
    assert out["choices"][0]["message"]["content"] == "ok"
    kinds = [e["kind"] for e in captured]
    assert "llm_request" in kinds and "llm_response" in kinds
    assert "cached_tokens" in captured[-1]["payload"]

    fixture_file = tmp_path / "recorded.json"
    emitter.save_fixture(fixture_file)
    assert json.loads(fixture_file.read_text(encoding="utf-8")) == captured


def test_client_live_uses_default_model_and_handles_null_usage():
    seen_payloads = []

    def fake_transport(payload):
        seen_payloads.append(payload)
        return {"id": "live-1", "model": payload["model"], "choices": [], "usage": None}

    client = AgentLabClient(
        backend="live",
        default_model="gpt-4o-mini",
        transport=fake_transport,
    )
    out = client.chat_completions([{"role": "user", "content": "hi"}])
    assert seen_payloads[0]["model"] == "gpt-4o-mini"
    assert out["id"] == "live-1"
