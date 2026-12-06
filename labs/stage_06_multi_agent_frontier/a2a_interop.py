from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

A2ATaskState = Literal["submitted", "working", "input_required", "completed", "failed", "canceled"]

_VALID_TRANSITIONS: dict[A2ATaskState, frozenset[A2ATaskState]] = {
    "submitted": frozenset({"working", "canceled", "failed"}),
    "working": frozenset({"input_required", "completed", "failed", "canceled"}),
    "input_required": frozenset({"working", "canceled", "failed"}),
    "completed": frozenset(),
    "failed": frozenset(),
    "canceled": frozenset(),
}


@dataclass(frozen=True)
class AgentCard:
    name: str
    version: str
    endpoint_url: str
    capabilities: tuple[str, ...]
    auth_schemes: tuple[str, ...] = ("bearer_oidc",)

    def supports(self, capability: str) -> bool:
        return capability in self.capabilities


@dataclass
class A2ATask:
    task_id: str
    tenant_id: str
    idempotency_key: str
    state: A2ATaskState = "submitted"
    handoff_hops: int = 0
    max_hops: int = 3
    history: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        if self.state not in _VALID_TRANSITIONS:
            raise ValueError(f"Invalid initial A2A state: {self.state!r}")
        if self.max_hops < 0 or self.handoff_hops < 0:
            raise ValueError("max_hops and handoff_hops must be >= 0")

    def transition(self, next_state: A2ATaskState, note: str = "") -> A2ATaskState:
        if next_state not in _VALID_TRANSITIONS[self.state]:
            raise ValueError(f"Illegal A2A transition: {self.state} -> {next_state}")
        self.state = next_state
        self.history.append(f"{next_state}:{note}" if note else next_state)
        return self.state

    def handoff(self, target_agent: str) -> int:
        if not target_agent or not target_agent.strip():
            raise ValueError("target_agent must be non-empty")
        if self.state != "working":
            raise ValueError("Handoff is only permitted while task is in 'working' state")
        if self.handoff_hops >= self.max_hops:
            self.transition("failed", "MAX_HANDOFF_HOPS_EXCEEDED")
            raise RuntimeError(f"Handoff livelock prevented after {self.max_hops} hops")
        self.handoff_hops += 1
        self.history.append(f"handoff->{target_agent}")
        return self.handoff_hops
