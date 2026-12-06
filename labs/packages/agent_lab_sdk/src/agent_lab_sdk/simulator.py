from __future__ import annotations

import uuid
from typing import Any

from agent_lab_sdk.lcp_cache import tokenize_text


class DeterministicSimulator:
    """Rule-based zero-API-key LLM simulator for interactive T2 Pyodide labs."""

    def __init__(self, scenario: dict[str, Any]) -> None:
        self._rules: list[dict[str, Any]] = list(scenario.get("rules", []))
        self._fallback: dict[str, Any] = dict(
            scenario.get("fallback", {"content": "[simulator] No rule matched."})
        )

    @staticmethod
    def _extract_tool_names(tools: list[dict[str, Any]] | None) -> set[str]:
        names: set[str] = set()
        for t in tools or []:
            fn = t.get("function") if isinstance(t, dict) else None
            if isinstance(fn, dict) and fn.get("name"):
                names.add(str(fn["name"]))
            elif isinstance(t, dict) and t.get("name"):
                names.add(str(t["name"]))
        return names

    def _matches(
        self,
        rule: dict[str, Any],
        messages: list[dict[str, Any]],
        tool_names: set[str],
    ) -> bool:
        if "when_has_tool" in rule and rule["when_has_tool"] not in tool_names:
            return False
        if "when_missing_tool" in rule and rule["when_missing_tool"] in tool_names:
            return False

        last_msg = messages[-1] if messages else {}
        if "when_last_role" in rule and last_msg.get("role") != rule["when_last_role"]:
            return False

        if "when_turn_gte" in rule and len(messages) < int(rule["when_turn_gte"]):
            return False

        if "when_user_contains" in rule:
            user_text = " ".join(
                str(m.get("content", "")) for m in messages if m.get("role") == "user"
            )
            if str(rule["when_user_contains"]) not in user_text:
                return False

        if "when_system_contains" in rule:
            sys_text = " ".join(
                str(m.get("content", "")) for m in messages if m.get("role") == "system"
            )
            if str(rule["when_system_contains"]) not in sys_text:
                return False

        if "when_tool_result_contains" in rule:
            tool_text = " ".join(
                str(m.get("content", "")) for m in messages if m.get("role") == "tool"
            )
            if str(rule["when_tool_result_contains"]) not in tool_text:
                return False

        return True

    def complete(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
        model: str = "sim-default",
        prompt_tokens: int | None = None,
        cached_tokens: int = 0,
    ) -> dict[str, Any]:
        tool_names = self._extract_tool_names(tools)
        chosen = self._fallback
        for rule in self._rules:
            if self._matches(rule, messages, tool_names):
                chosen = rule.get("response", self._fallback)
                break

        assistant_msg: dict[str, Any] = {
            "role": "assistant",
            "content": chosen.get("content"),
        }
        if "reasoning_content" in chosen:
            assistant_msg["reasoning_content"] = chosen["reasoning_content"]
        if "tool_calls" in chosen:
            assistant_msg["tool_calls"] = chosen["tool_calls"]

        completion_text = str(chosen.get("content") or "") + str(chosen.get("reasoning_content") or "")
        completion_tokens = max(1, len(tokenize_text(completion_text)))
        p_tokens = prompt_tokens if prompt_tokens is not None else max(
            1, sum(len(tokenize_text(str(m.get("content", "")))) for m in messages)
        )
        finish_reason = "tool_calls" if assistant_msg.get("tool_calls") else "stop"

        return {
            "id": f"sim-{uuid.uuid4().hex[:10]}",
            "object": "chat.completion",
            "model": model,
            "choices": [
                {
                    "index": 0,
                    "message": assistant_msg,
                    "finish_reason": finish_reason,
                }
            ],
            "usage": {
                "prompt_tokens": p_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": p_tokens + completion_tokens,
                "prompt_tokens_details": {
                    "cached_tokens": cached_tokens,
                },
            },
        }
