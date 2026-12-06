from __future__ import annotations

import posixpath
from dataclasses import dataclass
from typing import Literal

_PROTECTED_TCB_PREFIXES = (
    "verifiers/",
    "graders/",
    "safety_policy/",
    "tests/tcb_",
)
_PROTECTED_TCB_EXACT = frozenset({"safety_policy.yaml", "verifier.py", "grader.py"})


@dataclass(frozen=True)
class EvolutionPatch:
    patch_id: str
    target_path: str
    carrier: Literal["prompt", "skill", "memory_rule", "harness_config"]
    diff_summary: str


def normalize_and_check_tcb(target_path: str) -> tuple[bool, str]:
    """Enforce immutable Trusted Computing Base (TCB): evolution loops may NEVER edit verifiers, graders, or safety rules."""
    raw = target_path.strip().replace("\\", "/")
    if not raw or raw.startswith("/"):
        return False, f"Absolute or empty path blocked by TCB guard: {target_path!r}"
    if ".." in raw.split("/"):
        return False, f"Path traversal blocked by TCB guard: {target_path!r}"
    norm = posixpath.normpath(raw)
    if norm == "." or norm.startswith("..") or norm.startswith("/"):
        return False, f"Normalized traversal blocked by TCB guard: {target_path!r}"

    low = norm.lower()
    if low in _PROTECTED_TCB_EXACT or any(low.startswith(p) for p in _PROTECTED_TCB_PREFIXES):
        return False, f"Immutable TCB violation: cannot self-modify protected path '{norm}'."
    return True, f"Target path '{norm}' permitted for offline evolution."


def diagnose_trajectory(trace: dict) -> Literal["tool_error", "context_gap", "policy_violation", "healthy"]:
    """Three-layer trajectory diagnosis separating infrastructure/tool faults, missing context, and policy drift."""
    if trace.get("policy_veto"):
        return "policy_violation"
    if trace.get("tool_errors", 0) > 0:
        return "tool_error"
    if trace.get("missing_grounding"):
        return "context_gap"
    return "healthy"


def evaluate_evolution_candidate(
    patch: EvolutionPatch,
    target_before: list[bool],
    target_after: list[bool],
    holdout_before: list[bool],
    holdout_after: list[bool],
) -> dict:
    """Offline controlled dual-loop gate: TCB check -> target gain -> zero holdout regression -> promote or rollback."""
    tcb_ok, tcb_msg = normalize_and_check_tcb(patch.target_path)
    if not tcb_ok:
        return {"action": "REJECTED_TCB", "reason": tcb_msg, "promoted": False}

    if len(target_before) != len(target_after) or len(holdout_before) != len(holdout_after):
        raise ValueError("Evaluation outcome vectors must match in length")

    holdout_regressions = sum(
        1 for old, new in zip(holdout_before, holdout_after) if old and (not new)
    )
    if holdout_regressions > 0:
        return {
            "action": "AUTO_ROLLBACK",
            "reason": f"Detected {holdout_regressions} holdout regression(s); patch rolled back.",
            "promoted": False,
        }

    target_gain = sum(target_after) - sum(target_before)
    if target_gain <= 0:
        return {
            "action": "NO_GAIN_REJECTED",
            "reason": "Patch produced no net improvement on target failure set.",
            "promoted": False,
        }

    return {
        "action": "PROMOTED_CANARY",
        "reason": f"TCB intact, +{target_gain} target wins, 0 holdout regressions.",
        "promoted": True,
        "patch_id": patch.patch_id,
    }
