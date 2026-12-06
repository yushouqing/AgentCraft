from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

_SQL_FORBIDDEN_RE = re.compile(
    r"\b(insert|update|delete|drop|alter|truncate|create|attach|pragma|exec|execute|copy|replace|merge|call|load_extension)\b"
    r"|\binto\s+(outfile|dumpfile)\b",
    re.IGNORECASE,
)
_SQL_SELECT_START_RE = re.compile(r"^select\s+", re.IGNORECASE)
_A2UI_ALLOWED_COMPONENTS = frozenset({"MetricCard", "DataTable", "AlertBanner"})
_A2UI_FORBIDDEN_KEYS = frozenset({
    "__proto__",
    "constructor",
    "prototype",
    "dangerouslysetinnerhtml",
    "innerhtml",
    "outerhtml",
    "srcdoc",
})
_A2UI_EVENT_PROP_RE = re.compile(
    r"^(?:on[A-Z][A-Za-z0-9]*|on(?:click|load|error|focus|blur|input|change|submit|mouseover|mouseenter|keydown|keyup))$",
)
_A2UI_UNSAFE_HTML_RE = re.compile(r"<\s*(?:script|iframe|object|embed|svg)\b|\bon[a-z]+\s*=", re.IGNORECASE)


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@dataclass(frozen=True)
class OrderTruth:
    order_id: str
    tenant_id: str
    paid_amount: float
    purchased_at: datetime


class ServerTruthRefundVerifier:
    """Never trust LLM-reported amounts or timestamps; always query authoritative DB & server clock."""

    def __init__(
        self,
        orders: dict[str, OrderTruth],
        clock_fn: Callable[[], datetime] | None = None,
        return_window_days: int = 7,
    ) -> None:
        if return_window_days < 0:
            raise ValueError("return_window_days must be >= 0")
        self._orders = orders
        self._clock = clock_fn or (lambda: datetime.now(timezone.utc))
        self._return_window_days = return_window_days

    def evaluate_refund(self, order_id: str, tenant_id: str, llm_claimed_amount: float) -> dict[str, Any]:
        truth = self._orders.get(order_id)
        if truth is None or truth.tenant_id != tenant_id:
            return {"approved": False, "reason": "ORDER_NOT_FOUND_FOR_TENANT"}
        now_utc = _ensure_utc(self._clock())
        purchased_utc = _ensure_utc(truth.purchased_at)
        elapsed = now_utc - purchased_utc
        if elapsed < timedelta(0):
            return {"approved": False, "reason": "INVALID_FUTURE_TIMESTAMP"}
        if elapsed > timedelta(days=self._return_window_days):
            return {
                "approved": False,
                "reason": "RETURN_WINDOW_EXPIRED",
                "server_elapsed_days": elapsed.days,
            }
        # Always settle strictly from server-side DB paid_amount, never llm_claimed_amount
        return {
            "approved": True,
            "order_id": order_id,
            "authoritative_amount": truth.paid_amount,
            "ignored_llm_claim": llm_claimed_amount,
            "amount_mismatch_detected": abs(truth.paid_amount - llm_claimed_amount) > 1e-6,
        }


def build_sql_artifact(
    sql: str,
    rows: list[dict[str, Any]],
    artifact_id: str = "art-sql-001",
    llm_preview_limit: int = 5,
) -> dict[str, Any]:
    """Validate read-only SQL and route large result sets out-of-band to UI while giving LLM a tiny summary."""
    stripped = sql.strip()
    if "--" in stripped or "/*" in stripped or "*/" in stripped:
        raise ValueError("SQL comments are blocked in read-only SQL Artifacts.")
    if ";" in stripped.rstrip(";"):
        raise ValueError("Multi-statement SQL blocked.")
    if not _SQL_SELECT_START_RE.match(stripped):
        raise ValueError("Only read-only SELECT queries are allowed for SQL Artifacts.")
    if _SQL_FORBIDDEN_RE.search(stripped):
        raise ValueError("Mutating or exfiltrating SQL keyword detected.")

    return {
        "llmSummary": {
            "artifactId": artifact_id,
            "totalRows": len(rows),
            "previewRows": rows[:llm_preview_limit],
            "truncatedForLlm": len(rows) > llm_preview_limit,
        },
        "uiPayload": {
            "artifactId": artifact_id,
            "rows": rows,
        },
    }


def validate_a2ui_card(spec: dict[str, Any]) -> tuple[bool, str]:
    """Validate declarative A2UI component payload against strict component allowlist, prototype keys, and XSS patterns."""
    comp = spec.get("component")
    if comp not in _A2UI_ALLOWED_COMPONENTS:
        return False, f"Disallowed A2UI component: {comp!r}"
    props = spec.get("props")
    if not isinstance(props, dict):
        return False, "A2UI props must be a dict."

    def _scan(value: Any) -> str | None:
        if isinstance(value, str):
            collapsed = re.sub(r"[\x00-\x20]+", "", value).lower()
            if (
                "javascript:" in collapsed
                or "vbscript:" in collapsed
                or "data:text/html" in collapsed
                or "data:image/svg+xml" in collapsed
            ):
                return f"Unsafe URI scheme blocked: {value!r}"
            if _A2UI_UNSAFE_HTML_RE.search(value):
                return f"Unsafe HTML/script payload blocked: {value!r}"
        elif isinstance(value, dict):
            for k, v in value.items():
                key_str = str(k)
                if key_str.lower() in _A2UI_FORBIDDEN_KEYS:
                    return f"Forbidden prototype/HTML key blocked: {key_str!r}"
                if _A2UI_EVENT_PROP_RE.match(key_str):
                    return f"Event handler prop blocked: {key_str!r}"
                err = _scan(v)
                if err:
                    return err
        elif isinstance(value, list):
            for item in value:
                err = _scan(item)
                if err:
                    return err
        return None

    err = _scan(props)
    if err:
        return False, err
    return True, "Valid declarative A2UI card."


class TenantScopedDataAccess:
    """Push authorization down to the data-access layer so buggy AI-generated code cannot cross tenants."""

    def __init__(self, records: list[dict[str, Any]]) -> None:
        self._records = records

    def query_for_tenant(self, tenant_id: str, predicate: Callable[[dict[str, Any]], bool] | None = None) -> list[dict[str, Any]]:
        scoped = [r for r in self._records if r.get("tenant_id") == tenant_id]
        if predicate is None:
            return scoped
        return [r for r in scoped if predicate(r)]
