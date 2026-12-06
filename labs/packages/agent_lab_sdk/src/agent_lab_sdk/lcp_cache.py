from __future__ import annotations

import json
import re
from dataclasses import dataclass
from typing import Any

# Approximate BPE-style word/CJK/timestamp/punctuation tokenizer (zero external deps for Pyodide)
_TOKEN_RE = re.compile(r"[\u4e00-\u9fff]|\d{4}-\d{2}-\d{2}|\d{2}:\d{2}:\d{2}|[A-Za-z0-9_]+|[^\s]")


def tokenize_text(text: str) -> list[str]:
    return _TOKEN_RE.findall(text)


@dataclass(frozen=True)
class SegmentCacheInfo:
    role: str
    total_tokens: int
    cached_tokens: int
    uncached_tokens: int

    def to_dict(self) -> dict[str, Any]:
        return {
            "role": self.role,
            "totalTokens": self.total_tokens,
            "cachedTokens": self.cached_tokens,
            "uncachedTokens": self.uncached_tokens,
        }


@dataclass(frozen=True)
class CacheMetrics:
    total_tokens: int
    cached_tokens: int
    uncached_tokens: int
    cache_hit_ratio: float
    divergence_index: int
    segment_breakdown: list[SegmentCacheInfo]

    def to_dict(self) -> dict[str, Any]:
        return {
            "totalTokens": self.total_tokens,
            "cachedTokens": self.cached_tokens,
            "uncachedTokens": self.uncached_tokens,
            "cacheHitRatio": round(self.cache_hit_ratio, 4),
            "divergenceIndex": self.divergence_index,
            "segmentBreakdown": [s.to_dict() for s in self.segment_breakdown],
        }


class LcpCacheTracker:
    """Simulates RadixAttention / Prompt Cache longest-common-prefix reuse across turns."""

    def __init__(self) -> None:
        self._previous_prefixes: list[list[str]] = []

    def _serialize_segments(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None,
    ) -> list[tuple[str, list[str]]]:
        segments: list[tuple[str, list[str]]] = []
        if tools:
            serialized_tools = json.dumps(tools, sort_keys=True, ensure_ascii=False)
            segments.append(("tools", ["<|tools|>"] + tokenize_text(serialized_tools) + ["<|/tools|>"]))

        for msg in messages:
            role = str(msg.get("role", "unknown"))
            parts: list[str] = [f"<|{role}|>"]
            if msg.get("content") is not None:
                parts.extend(tokenize_text(str(msg["content"])))
            if msg.get("reasoning_content"):
                parts.append("<|think|>")
                parts.extend(tokenize_text(str(msg["reasoning_content"])))
            if msg.get("tool_calls"):
                parts.append("<|tool_calls|>")
                parts.extend(tokenize_text(json.dumps(msg["tool_calls"], sort_keys=True, ensure_ascii=False)))
            if msg.get("tool_call_id"):
                parts.append(str(msg["tool_call_id"]))
            parts.append("<|end|>")
            segments.append((role, parts))
        return segments

    def evaluate(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
    ) -> CacheMetrics:
        segments = self._serialize_segments(messages, tools)
        flat_tokens: list[str] = [tok for _, seg_tokens in segments for tok in seg_tokens]
        total = len(flat_tokens)

        best_lcp = 0
        for prev in self._previous_prefixes:
            limit = min(len(prev), total)
            matched = 0
            while matched < limit and prev[matched] == flat_tokens[matched]:
                matched += 1
            if matched > best_lcp:
                best_lcp = matched

        self._previous_prefixes.append(flat_tokens)

        breakdown: list[SegmentCacheInfo] = []
        cursor = 0
        for role, seg_tokens in segments:
            seg_len = len(seg_tokens)
            seg_cached = max(0, min(seg_len, best_lcp - cursor))
            breakdown.append(
                SegmentCacheInfo(
                    role=role,
                    total_tokens=seg_len,
                    cached_tokens=seg_cached,
                    uncached_tokens=seg_len - seg_cached,
                )
            )
            cursor += seg_len

        ratio = (best_lcp / total) if total > 0 else 0.0
        return CacheMetrics(
            total_tokens=total,
            cached_tokens=best_lcp,
            uncached_tokens=total - best_lcp,
            cache_hit_ratio=ratio,
            divergence_index=best_lcp,
            segment_breakdown=breakdown,
        )
