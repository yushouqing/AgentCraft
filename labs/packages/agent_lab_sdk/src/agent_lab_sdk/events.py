from __future__ import annotations

import json
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Literal

EventKind = Literal[
    "stdout",
    "stderr",
    "llm_request",
    "llm_delta",
    "llm_response",
    "tool_start",
    "tool_end",
    "sidecar_verdict",
    "state_snapshot",
    "assertion_result",
    "run_complete",
]


@dataclass(frozen=True)
class TraceEvent:
    event_id: str
    timestamp_ms: int
    kind: EventKind
    payload: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "eventId": self.event_id,
            "timestampMs": self.timestamp_ms,
            "kind": self.kind,
            "payload": self.payload,
        }


class TraceEmitter:
    """Collects and optionally streams AgentTraceEvent dicts matching Spec §5.3.4."""

    def __init__(self, sink: Callable[[dict[str, Any]], None] | None = None) -> None:
        self._sink = sink
        self.events: list[dict[str, Any]] = []

    def emit(self, kind: EventKind, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        event = TraceEvent(
            event_id=uuid.uuid4().hex[:12],
            timestamp_ms=int(time.time() * 1000),
            kind=kind,
            payload=dict(payload or {}),
        ).to_dict()
        self.events.append(event)
        if self._sink is not None:
            self._sink(event)
        return event

    def save_fixture(self, path: str | Path) -> None:
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(self.events, ensure_ascii=False, indent=2), encoding="utf-8")
