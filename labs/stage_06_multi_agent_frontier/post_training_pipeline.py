from __future__ import annotations

import re
from dataclasses import dataclass

_PHONE_RE = re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")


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
    """Verify assistant-only loss masking: system/user/tool observations MUST have loss_mask == 0."""
    if not segments:
        return False, "Empty trajectory."
    has_assistant_loss = False
    for idx, seg in enumerate(segments):
        role = seg.get("role")
        mask = seg.get("loss_mask")
        if role in ("system", "user", "tool") and mask != 0:
            return False, f"Loss mask leak on non-assistant role '{role}' at segment {idx}."
        if role == "assistant":
            if mask not in (0, 1):
                return False, f"Invalid mask value {mask!r} at segment {idx}."
            if mask == 1:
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
    if tool_format_errors < 0:
        raise ValueError("tool_format_errors must be >= 0")
    base = 1.0 if verified_pass else 0.0
    format_penalty = 0.25 * tool_format_errors
    length_penalty = 0.2 * max(0.0, overlong_ratio)
    return round(max(-1.0, base - format_penalty - length_penalty), 4)
