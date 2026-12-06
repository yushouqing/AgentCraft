from __future__ import annotations

REQUIRED_EXPERT_CONTROLS: tuple[str, ...] = (
    "static_prefix_cache_gt_85pct",
    "dual_layer_memory_and_wal",
    "tenant_rbac_retrieval_pushdown",
    "mcp_anti_shadowing_gateway",
    "sidecar_input_isolated_gate",
    "async_placeholder_tool_repair",
    "seven_tool_workspace_confined",
    "shell_ast_and_default_deny_egress",
    "otel_genai_and_mcnemar_gate",
    "immutable_tcb_dual_loop",
    "multi_agent_cascade_cancel",
    "dotnet9_a2a_finops_bridge",
)


def audit_shoppilot_v1_architecture(
    automated_contracts: dict[str, bool],
    rubric_self_score: float = 1.0,
) -> dict:
    """Capstone 6 Expert Graduation Exam: 12-item automated contract check (70%) + architecture rubric (30%)."""
    if isinstance(rubric_self_score, bool) or not (0.0 <= rubric_self_score <= 1.0):
        raise ValueError("rubric_self_score must be a float within [0.0, 1.0]")

    missing_or_failed = [k for k in REQUIRED_EXPERT_CONTROLS if automated_contracts.get(k) is not True]
    passed_count = len(REQUIRED_EXPERT_CONTROLS) - len(missing_or_failed)
    contract_ratio = passed_count / len(REQUIRED_EXPERT_CONTROLS)
    raw_score = (contract_ratio * 0.7 + rubric_self_score * 0.3) * 100
    weighted_score = round(raw_score, 1)
    graduated = len(missing_or_failed) == 0 and raw_score >= 90.0

    return {
        "passedContracts": passed_count,
        "totalContracts": len(REQUIRED_EXPERT_CONTROLS),
        "failedControls": missing_or_failed,
        "weightedScore": weighted_score,
        "graduated": graduated,
    }
