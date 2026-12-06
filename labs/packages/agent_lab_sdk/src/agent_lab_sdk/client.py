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
        default_model: str = "sim-default",
    ) -> None:
        self.backend = backend
        self.default_model = default_model or "sim-default"
        self.emitter = emitter or TraceEmitter()
        self.cache_tracker = LcpCacheTracker()
        self._simulator = DeterministicSimulator(scenario or {})
        self._transport = transport
        self._turn = 0

    def chat_completions(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
        model: str | None = None,
    ) -> dict[str, Any]:
        self._turn += 1
        effective_model = model if (model and not (self.backend == "live" and model == "sim-default")) else self.default_model
        started = time.perf_counter()
        cache_metrics = self.cache_tracker.evaluate(messages, tools)

        self.emitter.emit(
            "llm_request",
            {
                "turn": self._turn,
                "model": effective_model,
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
                model=effective_model,
                prompt_tokens=cache_metrics.total_tokens,
                cached_tokens=cache_metrics.cached_tokens,
            )
        else:
            if self._transport is None:
                raise RuntimeError("Live backend requires a configured HTTP transport.")
            payload: dict[str, Any] = {
                "model": effective_model,
                "messages": messages,
                "stream": False,
            }
            if tools:
                payload["tools"] = tools
            response = self._transport(payload) or {}

        choices = response.get("choices") or []
        first_choice = choices[0] if isinstance(choices, list) and len(choices) > 0 and isinstance(choices[0], dict) else {}
        msg = first_choice.get("message") or {}

        if msg.get("reasoning_content"):
            self.emitter.emit("llm_delta", {"reasoning_content": msg["reasoning_content"]})
        if msg.get("content"):
            self.emitter.emit("llm_delta", {"content": msg["content"]})
        if msg.get("tool_calls"):
            self.emitter.emit("llm_delta", {"tool_calls": msg["tool_calls"]})

        usage = response.get("usage")
        usage_dict = usage if isinstance(usage, dict) else {}
        details = usage_dict.get("prompt_tokens_details")
        cached = details.get("cached_tokens") if isinstance(details, dict) else None
        if cached is None:
            cached = usage_dict.get("prompt_cache_hit_tokens", cache_metrics.cached_tokens)

        latency_ms = round((time.perf_counter() - started) * 1000, 2)
        self.emitter.emit(
            "llm_response",
            {
                "turn": self._turn,
                "model": response.get("model", effective_model),
                "prompt_tokens": usage_dict.get("prompt_tokens", cache_metrics.total_tokens),
                "completion_tokens": usage_dict.get("completion_tokens", 0),
                "cached_tokens": cached,
                "cache_hit_ratio": cache_metrics.cache_hit_ratio,
                "latency_ms": latency_ms,
                "finish_reason": first_choice.get("finish_reason", "stop"),
            },
        )
        return response
