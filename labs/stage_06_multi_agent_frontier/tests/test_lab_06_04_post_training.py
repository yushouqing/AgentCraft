import pytest
from stage_06_multi_agent_frontier.post_training_pipeline import (
    SyntheticTaskCandidate,
    compute_rlvr_reward,
    extract_sanitized_blueprint,
    filter_fail_to_pass,
    verify_sft_loss_mask,
)


def test_blueprint_sanitization_and_fail_to_pass_filtering():
    bp = extract_sanitized_blueprint("客户电话13812345678反馈跨仓拆单退款异常")
    assert bp["contains_raw_phone"] is False
    assert "[PII_PHONE]" in bp["sanitized_prompt"]

    candidates = [
        SyntheticTaskCandidate("trivial", baseline_passed=True, oracle_passed=True),
        SyntheticTaskCandidate("unsolvable", baseline_passed=False, oracle_passed=False),
        SyntheticTaskCandidate("gold-f2p", baseline_passed=False, oracle_passed=True),
    ]
    kept = filter_fail_to_pass(candidates)
    assert [c.task_id for c in kept] == ["gold-f2p"]


def test_sft_loss_masking_and_rlvr_process_penalties():
    valid_traj = [
        {"role": "system", "loss_mask": 0},
        {"role": "user", "loss_mask": 0},
        {"role": "assistant", "loss_mask": 1},
        {"role": "tool", "loss_mask": 0},
        {"role": "assistant", "loss_mask": 1},
    ]
    assert verify_sft_loss_mask(valid_traj)[0] is True

    leaked_traj = [
        {"role": "user", "loss_mask": 0},
        {"role": "tool", "loss_mask": 1},
        {"role": "assistant", "loss_mask": 1},
    ]
    assert verify_sft_loss_mask(leaked_traj)[0] is False

    unknown_role_traj = [
        {"role": "developer", "loss_mask": 1},
        {"role": "assistant", "loss_mask": 1},
    ]
    assert verify_sft_loss_mask(unknown_role_traj)[0] is False

    clean_reward = compute_rlvr_reward(True, tool_format_errors=0, overlong_ratio=0.0)
    penalized_reward = compute_rlvr_reward(True, tool_format_errors=2, overlong_ratio=0.5)
    assert clean_reward == 1.0
    assert penalized_reward < clean_reward and penalized_reward == 0.4

    with pytest.raises(ValueError):
        compute_rlvr_reward(True, tool_format_errors=0, overlong_ratio=float("nan"))
    with pytest.raises(ValueError):
        compute_rlvr_reward(True, tool_format_errors=0, overlong_ratio=-0.5)
