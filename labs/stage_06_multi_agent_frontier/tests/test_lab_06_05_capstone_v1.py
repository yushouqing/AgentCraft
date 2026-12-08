from pathlib import Path

from stage_06_multi_agent_frontier.capstone_shoppilot_v1 import (
    REQUIRED_EXPERT_CONTROLS,
    audit_shoppilot_v1_architecture,
    execute_shoppilot_v1_integration_suite,
)


def test_capstone_6_executes_all_12_real_cross_stage_engines_end_to_end(tmp_path: Path):
    assert len(REQUIRED_EXPERT_CONTROLS) == 12

    live_contracts = execute_shoppilot_v1_integration_suite(tmp_path)
    assert set(live_contracts.keys()) == set(REQUIRED_EXPERT_CONTROLS)
    assert all(live_contracts.values()), (
        f"Live integration controls failed: {[k for k, v in live_contracts.items() if not v]}"
    )

    grad = audit_shoppilot_v1_architecture(live_contracts, rubric_self_score=0.95)
    assert grad["passedContracts"] == 12
    assert grad["graduated"] is True
    assert grad["weightedScore"] >= 95.0

    missing_tcb = dict(live_contracts)
    missing_tcb["immutable_tcb_dual_loop"] = False
    failed = audit_shoppilot_v1_architecture(missing_tcb, rubric_self_score=1.0)
    assert failed["graduated"] is False
    assert failed["failedControls"] == ["immutable_tcb_dual_loop"]
