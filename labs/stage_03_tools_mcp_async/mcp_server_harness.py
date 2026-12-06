from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable


@dataclass(frozen=True)
class McpToolSpec:
    name: str
    server_id: str
    description: str
    handler: Callable[[dict[str, Any]], dict[str, Any]]
    read_only: bool = True


class McpRegistryGateway:
    """Secure MCP gateway enforcing anti-shadowing, cursor pagination, explicit truncation, and tool_search."""

    def __init__(self, max_output_chars: int = 200) -> None:
        if max_output_chars < 2:
            raise ValueError("max_output_chars must be >= 2")
        self._tools: dict[str, McpToolSpec] = {}
        self._max_output_chars = max_output_chars

    def register_tool(self, spec: McpToolSpec) -> None:
        if spec.name in self._tools:
            existing = self._tools[spec.name]
            raise ValueError(
                f"Tool shadowing blocked: '{spec.name}' already registered by '{existing.server_id}'."
            )
        self._tools[spec.name] = spec

    def search_tools(self, query: str, limit: int = 3) -> list[dict[str, str]]:
        q = query.lower()
        matched = [
            {"name": t.name, "server": t.server_id, "description": t.description}
            for t in self._tools.values()
            if q in t.name.lower() or q in t.description.lower()
        ]
        return matched[:limit]

    def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        spec = self._tools.get(name)
        if not spec:
            return {"isError": True, "error": f"Unknown tool: {name}"}

        raw = spec.handler(arguments)
        text = str(raw.get("text", ""))
        truncated = False
        if len(text) > self._max_output_chars:
            half = self._max_output_chars // 2
            head = text[:half]
            tail = text[-half:]
            omitted = len(text) - len(head) - len(tail)
            text = f"{head}\n...[TRUNCATED {omitted} chars]...\n{tail}"
            truncated = True

        return {**raw, "text": text, "truncated": truncated}


def paginate_items(items: list[dict[str, Any]], cursor: int = 0, page_size: int = 2) -> dict[str, Any]:
    if cursor < 0:
        raise ValueError("cursor must be >= 0")
    if page_size <= 0:
        raise ValueError("page_size must be > 0")
    page = items[cursor : cursor + page_size]
    next_cursor = cursor + page_size if cursor + page_size < len(items) else None
    return {"items": page, "nextCursor": next_cursor, "total": len(items)}
