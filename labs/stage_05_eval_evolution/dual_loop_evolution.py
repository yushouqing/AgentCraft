from __future__ import annotations

import posixpath
import re
from dataclasses import dataclass
from typing import Literal

_PROTECTED_TCB_DIRS = frozenset({"verifiers", "graders", "safety_policy"})
_PROTECTED_TCB_EXACT = frozenset({"safety_policy.yaml", "verifier.py", "grader.py"})
_WIN_DRIVE_RE = re.compile(r"^[A-Za-z]:")


@dataclass(frozen=True)
class EvolutionPatch:
    patch_id: str
    target_path: str
    carrier: Literal["prompt", "skill", "memory_rule", "harness_config"]
    diff_summary: str


def normalize_and_check_tcb(target_path: str) -> tuple[bool, str]:
    """Enforce immutable Trusted Computing Base (TCB): evolution loops may NEVER edit verifiers, graders, or safety rules."""
    if "\x00" in target_path:
        return False, "Null byte blocked by TCB guard."
    raw = target_path.strip().replace("\\", "/")
    if not raw or raw.startswith("/") or _WIN_DRIVE_RE.match(raw):
        return False, f"Absolute, drive-prefixed, or empty path blocked by TCB guard: {target_path!r}"
    if ".." in raw.split("/"):
        return False, f"Path traversal blocked by TCB guard: {target_path!r}"
    norm = posixpath.normpath(raw)
    if norm == "." or norm.startswith("..") or norm.startswith("/"):
        return False, f"Normalized traversal blocked by TCB guard: {target_path!r}"

    parts = [p for p in norm.lower().split("/") if p]
    if any(seg in _PROTECTED_TCB_DIRS for seg in parts):
        return False, f"Immutable TCB violation: cannot self-modify protected directory in '{norm}'."
    if parts[-1] in _PROTECTED_TCB_EXACT or any(seg.startswith("tcb_") for seg in parts):
        return False, f"Immutable TCB violation: cannot self-modify protected file '{norm}'."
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
    """Offline controlled dual-loop gate: TCB check -> non-empty holdout -> target gain -> zero holdout regression."""
    tcb_ok, tcb_msg = normalize_and_check_tcb(patch.target_path)
    if not tcb_ok:
        return {"action": "REJECTED_TCB", "reason": tcb_msg, "promoted": False}

    if not target_before or not holdout_before:
        raise ValueError("Target and holdout evaluation vectors must be non-empty")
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
