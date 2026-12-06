from __future__ import annotations

import time
from typing import Any, Callable, Literal

from agent_lab_sdk.events import TraceEmitter
from agent_lab_sdk.lcp_cache import LcpCacheTracker
from agent_lab_sdk.simulator import DeterministicSimulator

TransportFn = Callable[[dict[str, Any]], dict[str, Any]]


class AgentLabClient:
    """Unified OpenAI-compatible client supporting deterministic simulator and live BYOK transport."""

    def __init__(
        self,
        backend: Literal["simulator", "live"] = "simulator",
        scenario: dict[str, Any] | None = None,
        transport: TransportFn | None = None,
        emitter: TraceEmitter | None = None,
    ) -> None:
        self.backend = backend
        self.emitter = emitter or TraceEmitter()
        self.cache_tracker = LcpCacheTracker()
        self._simulator = DeterministicSimulator(scenario or {})
        self._transport = transport
        self._turn = 0

    def chat_completions(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
        model: str = "sim-default",
    ) -> dict[str, Any]:
        self._turn += 1
        started = time.perf_counter()
        cache_metrics = self.cache_tracker.evaluate(messages, tools)

        self.emitter.emit(
            "llm_request",
            {
                "turn": self._turn,
                "model": model,
                "backend": self.backend,
                "messages": messages,
                "tools": tools or [],
                "cache": cache_metrics.to_dict(),
            },
        )

        if self.backend == "simulator":
            response = self._simulator.complete(
                messages=messages,
                tools=tools,
                model=model,
                prompt_tokens=cache_metrics.total_tokens,
                cached_tokens=cache_metrics.cached_tokens,
            )
        else:
            if self._transport is None:
                raise RuntimeError("Live backend requires a configured HTTP transport.")
            payload: dict[str, Any] = {
                "model": model,
                "messages": messages,
                "stream": False,
            }
            if tools:
                payload["tools"] = tools
            response = self._transport(payload)

        msg = response.get("choices", [{}])[0].get("message", {})
        if msg.get("reasoning_content"):
            self.emitter.emit("llm_delta", {"reasoning_content": msg["reasoning_content"]})
        if msg.get("content"):
            self.emitter.emit("llm_delta", {"content": msg["content"]})
        if msg.get("tool_calls"):
            self.emitter.emit("llm_delta", {"tool_calls": msg["tool_calls"]})

        usage = response.get("usage", {})
        cached = (
            usage.get("prompt_tokens_details", {}).get("cached_tokens")
            if isinstance(usage.get("prompt_tokens_details"), dict)
            else None
        )
        if cached is None:
            cached = cache_metrics.cached_tokens

        latency_ms = round((time.perf_counter() - started) * 1000, 2)
        self.emitter.emit(
            "llm_response",
            {
                "turn": self._turn,
                "model": response.get("model", model),
                "prompt_tokens": usage.get("prompt_tokens", cache_metrics.total_tokens),
                "completion_tokens": usage.get("completion_tokens", 0),
                "cached_tokens": cached,
                "cache_hit_ratio": cache_metrics.cache_hit_ratio,
                "latency_ms": latency_ms,
                "finish_reason": response.get("choices", [{}])[0].get("finish_reason", "stop"),
            },
        )
        return response
