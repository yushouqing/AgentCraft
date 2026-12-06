from stage_06_multi_agent_frontier.capstone_shoppilot_v1 import (
    REQUIRED_EXPERT_CONTROLS,
    audit_shoppilot_v1_architecture,
)


def test_capstone_6_requires_all_12_expert_architecture_controls_to_graduate():
    assert len(REQUIRED_EXPERT_CONTROLS) == 12

    all_pass = {k: True for k in REQUIRED_EXPERT_CONTROLS}
    grad = audit_shoppilot_v1_architecture(all_pass, rubric_self_score=0.95)
    assert grad["passedContracts"] == 12
    assert grad["graduated"] is True
    assert grad["weightedScore"] >= 95.0

    missing_tcb = dict(all_pass)
    missing_tcb["immutable_tcb_dual_loop"] = False
    failed = audit_shoppilot_v1_architecture(missing_tcb, rubric_self_score=1.0)
    assert failed["graduated"] is False
    assert failed["failedControls"] == ["immutable_tcb_dual_loop"]
