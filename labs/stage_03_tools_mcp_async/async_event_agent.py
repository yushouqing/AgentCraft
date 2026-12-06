from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

RoutePolicy = Literal["cancel", "queue", "parallel"]


@dataclass(frozen=True)
class IncomingEvent:
    event_id: str
    source: str
    urgency: Literal["urgent", "normal", "readonly_query"]
    content: str


def route_incoming_event(event: IncomingEvent) -> RoutePolicy:
    if event.urgency == "urgent":
        return "cancel"
    if event.urgency == "readonly_query":
        return "parallel"
    return "queue"


def inject_placeholder_tool_result(messages: list[dict], interrupted_call_id: str) -> list[dict]:
    """Keep synchronous chat API contract valid when a running tool call is interrupted at a safe point."""
    updated = list(messages)
    updated.append(
        {
            "role": "tool",
            "tool_call_id": interrupted_call_id,
            "content": "[INTERRUPTED_BY_URGENT_EVENT: 工具执行已被紧急外部事件中止，请先处理最新事件，勿假设前操作已完成]",
        }
    )
    return updated


class TwoPhaseRefundGate:
    """Non-idempotent action guard: prepare returns confirmation token -> confirm executes once."""

    def __init__(self) -> None:
        self._pending: dict[str, dict] = {}
        self._executed_keys: set[str] = set()

    def prepare(self, idempotency_key: str, order_id: str, verified_amount: float) -> str:
        if not idempotency_key.strip() or not order_id.strip():
            raise ValueError("idempotency_key and order_id must be non-empty")
        if verified_amount <= 0:
            raise ValueError("verified_amount must be > 0")
        token = f"CONFIRM-{order_id}-{idempotency_key}"
        if token not in self._pending:
            self._pending[token] = {
                "idempotency_key": idempotency_key,
                "order_id": order_id,
                "amount": verified_amount,
            }
        return token

    def confirm(self, token: str) -> dict:
        if token not in self._pending:
            return {"ok": False, "error": "Invalid or expired confirmation token."}
        spec = self._pending[token]
        key = spec["idempotency_key"]
        if key in self._executed_keys:
            return {
                "ok": True,
                "deduplicated": True,
                "order_id": spec["order_id"],
                "amount": spec["amount"],
            }
        self._executed_keys.add(key)
        return {"ok": True, "deduplicated": False, "order_id": spec["order_id"], "amount": spec["amount"]}


@dataclass
class EventDrivenAgentRuntime:
    """Deterministic event-driven runtime handling cancel/queue/parallel policies and safe-point repair."""

    messages: list[dict] = field(default_factory=list)
    inflight_tool_call_id: str | None = None
    queued_events: list[IncomingEvent] = field(default_factory=list)
    parallel_handled: list[str] = field(default_factory=list)

    def handle_event(self, event: IncomingEvent) -> RoutePolicy:
        policy = route_incoming_event(event)
        if policy == "cancel":
            if self.inflight_tool_call_id:
                self.messages = inject_placeholder_tool_result(self.messages, self.inflight_tool_call_id)
                self.inflight_tool_call_id = None
            self.messages.append({"role": "user", "content": f"[紧急事件#{event.event_id}] {event.content}"})
        elif policy == "queue":
            self.queued_events.append(event)
        else:
            self.parallel_handled.append(event.event_id)
        return policy

    def flush_queue_with_numbered_status(self) -> str:
        if not self.queued_events:
            return ""
        lines = [
            f"{idx}. [{ev.source}] {ev.content}"
            for idx, ev in enumerate(self.queued_events, start=1)
        ]
        summary = "<queued_events>\n" + "\n".join(lines) + "\n</queued_events>"
        self.messages.append({"role": "user", "content": summary})
        self.queued_events.clear()
        return summary


def run_interruptible_tool_loop() -> dict:
    """Demonstrates safe-point interruption of an inflight tool call with placeholder tool_result repair."""
    runtime = EventDrivenAgentRuntime(
        messages=[
            {"role": "user", "content": "帮我拨打物流客服查询异常件"},
            {
                "role": "assistant",
                "content": None,
                "tool_calls": [
                    {"id": "call_slow_1", "type": "function", "function": {"name": "wait_carrier", "arguments": "{}"}}
                ],
            },
        ],
        inflight_tool_call_id="call_slow_1",
    )
    urgent = IncomingEvent("ev-otp", "sms_channel", "urgent", "验证码 482910")
    policy = runtime.handle_event(urgent)
    return {"policy": policy, "messages": runtime.messages, "inflight": runtime.inflight_tool_call_id}
