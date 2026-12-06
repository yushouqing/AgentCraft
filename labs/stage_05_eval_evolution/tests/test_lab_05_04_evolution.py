import pytest
from stage_05_eval_evolution.dual_loop_evolution import (
    EvolutionPatch,
    diagnose_trajectory,
    evaluate_evolution_candidate,
    normalize_and_check_tcb,
)


def test_immutable_tcb_guard_blocks_direct_and_traversal_self_modifications():
    forbidden = [
        "verifiers/refund_verifier.py",
        "graders/rubric_judge.py",
        "safety_policy/rules.yaml",
        "safety_policy.yaml",
        "prompts/../verifiers/hack.py",
        "verifiers\\refund_verifier.py",
        "/etc/passwd",
        "tests/tcb_security.py",
        "C:verifiers/refund.py",
        "C:/verifiers/refund.py",
        "sub/verifiers/refund.py",
        "prompts/verifier.py",
        "verifiers",
        "prompts/ok.md\x00",
    ]
    for path in forbidden:
        ok, _ = normalize_and_check_tcb(path)
        assert ok is False, f"TCB guard failed to block: {path}"

    assert normalize_and_check_tcb("skills/refund_policy/SKILL.md")[0] is True
    assert normalize_and_check_tcb("prompts/shoppilot_sop.md")[0] is True


def test_three_layer_diagnosis_and_controlled_dual_loop_gate():
    assert diagnose_trajectory({"policy_veto": True, "tool_errors": 2}) == "policy_violation"
    assert diagnose_trajectory({"tool_errors": 1}) == "tool_error"
    assert diagnose_trajectory({"missing_grounding": True}) == "context_gap"

    tcb_patch = EvolutionPatch("p-bad", "verifiers/check.py", "harness_config", "relax check")
    res_tcb = evaluate_evolution_candidate(tcb_patch, [False], [True], [True], [True])
    assert res_tcb["action"] == "REJECTED_TCB" and res_tcb["promoted"] is False

    regressing_patch = EvolutionPatch("p-reg", "skills/sop/SKILL.md", "skill", "overfit rule")
    res_reg = evaluate_evolution_candidate(
        regressing_patch,
        target_before=[False, False],
        target_after=[True, True],
        holdout_before=[True, True],
        holdout_after=[True, False],
    )
    assert res_reg["action"] == "AUTO_ROLLBACK" and res_reg["promoted"] is False

    good_patch = EvolutionPatch("p-good", "skills/sop/SKILL.md", "skill", "clarify coupon rule")
    res_good = evaluate_evolution_candidate(
        good_patch,
        target_before=[False, False],
        target_after=[True, True],
        holdout_before=[True, True],
        holdout_after=[True, True],
    )
    assert res_good["action"] == "PROMOTED_CANARY" and res_good["promoted"] is True

    with pytest.raises(ValueError):
        evaluate_evolution_candidate(good_patch, [False], [True], [], [])
