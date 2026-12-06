from __future__ import annotations

import math
import re
from dataclasses import dataclass

_PHONE_RE = re.compile(r"(?<!\d)1[3-9]\d(?:[\s-]?\d{4}){2}(?!\d)")
_ALLOWED_ROLES = frozenset({"system", "user", "tool", "assistant"})


def extract_sanitized_blueprint(raw_log: str, domain: str = "ecommerce_refund") -> dict:
    """Strip PII from production ticket logs to form a clean synthetic task blueprint."""
    sanitized = _PHONE_RE.sub("[PII_PHONE]", raw_log.strip())
    return {"domain": domain, "sanitized_prompt": sanitized, "contains_raw_phone": bool(_PHONE_RE.search(sanitized))}


@dataclass(frozen=True)
class SyntheticTaskCandidate:
    task_id: str
    baseline_passed: bool
    oracle_passed: bool


def filter_fail_to_pass(candidates: list[SyntheticTaskCandidate]) -> list[SyntheticTaskCandidate]:
    """Keep strictly Fail-to-Pass tasks: baseline fails (non-trivial) AND oracle passes (solvable & verified)."""
    return [c for c in candidates if (not c.baseline_passed) and c.oracle_passed]


def verify_sft_loss_mask(segments: list[dict]) -> tuple[bool, str]:
    """Verify strict assistant-only loss masking: unknown roles rejected; system/user/tool MUST have int mask == 0."""
    if not segments:
        return False, "Empty trajectory."
    has_assistant_loss = False
    for idx, seg in enumerate(segments):
        role = seg.get("role")
        mask = seg.get("loss_mask")
        if role not in _ALLOWED_ROLES:
            return False, f"Unknown or disallowed role {role!r} at segment {idx}."
        if type(mask) is not int or mask not in (0, 1):
            return False, f"Invalid mask value {mask!r} at segment {idx}."
        if role != "assistant":
            if mask != 0:
                return False, f"Loss mask leak on non-assistant role '{role}' at segment {idx}."
        elif mask == 1:
            has_assistant_loss = True
    if not has_assistant_loss:
        return False, "No trainable assistant tokens found."
    return True, "Valid assistant-only SFT loss mask."


def compute_rlvr_reward(
    verified_pass: bool,
    tool_format_errors: int = 0,
    overlong_ratio: float = 0.0,
) -> float:
    """Verifiable outcome reward (RLVR) shaped by deterministic process-constraint penalties."""
    if type(tool_format_errors) is not int or tool_format_errors < 0:
        raise ValueError("tool_format_errors must be a non-negative integer")
    if isinstance(overlong_ratio, bool) or not isinstance(overlong_ratio, (int, float)):
        raise ValueError("overlong_ratio must be a finite non-negative number")
    if not math.isfinite(overlong_ratio) or overlong_ratio < 0.0:
        raise ValueError("overlong_ratio must be finite and >= 0.0")
    base = 1.0 if verified_pass else 0.0
    format_penalty = 0.25 * tool_format_errors
    length_penalty = 0.2 * float(overlong_ratio)
    return round(max(-1.0, base - format_penalty - length_penalty), 4)
