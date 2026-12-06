from pathlib import Path
import pytest
from stage_06_multi_agent_frontier.a2a_interop import A2ATask, AgentCard

LABS_ROOT = Path(__file__).resolve().parents[2]


def test_a2a_agent_card_and_task_state_machine_prevent_illegal_transitions_and_livelock():
    card = AgentCard(
        name="ShopPilot-DotNet9-OrderHub",
        version="1.0.0",
        endpoint_url="https://orders.internal/a2a/tasks",
        capabilities=("order.lookup", "refund.precheck"),
    )
    assert card.supports("refund.precheck") is True
    assert card.supports("drop.db") is False

    task = A2ATask(task_id="t-1", tenant_id="tenant_a", idempotency_key="idem-1", max_hops=2)
    assert task.transition("working", "started") == "working"
    assert task.handoff("policy-agent") == 1
    assert task.handoff("risk-agent") == 2

    with pytest.raises(RuntimeError, match="Handoff livelock prevented"):
        task.handoff("loop-agent")
    assert task.state == "failed"

    with pytest.raises(ValueError, match="Illegal A2A transition"):
        task.transition("working")


def test_dotnet9_bridge_sample_contains_a2a_card_rbac_and_idempotency():
    csproj = LABS_ROOT / "dotnet_bridge_samples" / "ShopPilotA2ABridge" / "ShopPilotA2ABridge.csproj"
    program = LABS_ROOT / "dotnet_bridge_samples" / "ShopPilotA2ABridge" / "Program.cs"
    assert csproj.is_file() and "net9.0" in csproj.read_text(encoding="utf-8")
    src = program.read_text(encoding="utf-8")
    assert "/.well-known/agent.json" in src
    assert "X-Tenant-Id" in src
    assert "Idempotency-Key" in src
    assert "Deduplicated = true" in src
    assert "SupportedCapabilities" in src
