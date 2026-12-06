import pytest
from stage_03_tools_mcp_async.async_event_agent import (
    EventDrivenAgentRuntime,
    IncomingEvent,
    TwoPhaseRefundGate,
    route_incoming_event,
    run_interruptible_tool_loop,
)


def test_event_router_maps_three_strategies():
    assert route_incoming_event(IncomingEvent("1", "sms", "urgent", "OTP")) == "cancel"
    assert route_incoming_event(IncomingEvent("2", "chat", "normal", "催单")) == "queue"
    assert route_incoming_event(IncomingEvent("3", "api", "readonly_query", "查余额")) == "parallel"


def test_interruptible_async_loop_repairs_tool_result_placeholder():
    result = run_interruptible_tool_loop()
    assert result["policy"] == "cancel"
    assert result["inflight"] is None
    msgs = result["messages"]
    assert msgs[2]["role"] == "tool" and msgs[2]["tool_call_id"] == "call_slow_1"
    assert "INTERRUPTED_BY_URGENT_EVENT" in msgs[2]["content"]
    assert "482910" in msgs[3]["content"]


def test_queued_events_render_numbered_status_to_prevent_last_only_bias():
    rt = EventDrivenAgentRuntime()
    rt.handle_event(IncomingEvent("e1", "chat", "normal", "改地址到上海"))
    rt.handle_event(IncomingEvent("e2", "chat", "normal", "顺便开发票"))
    flushed = rt.flush_queue_with_numbered_status()
    assert "1. [chat] 改地址到上海" in flushed
    assert "2. [chat] 顺便开发票" in flushed


def test_two_phase_refund_gate_enforces_idempotency():
    gate = TwoPhaseRefundGate()
    assert gate.confirm("FAKE-TOKEN")["ok"] is False
    with pytest.raises(ValueError):
        gate.prepare("idem-bad", "ORD-1001", -10.0)
    token = gate.prepare("idem-1001", "ORD-1001", 299.0)
    r1 = gate.confirm(token)
    r2 = gate.confirm(token)
    assert r1["ok"] is True and r1["deduplicated"] is False and r1["amount"] == 299.0
    assert r2["ok"] is True and r2["deduplicated"] is True and r2["amount"] == 299.0
