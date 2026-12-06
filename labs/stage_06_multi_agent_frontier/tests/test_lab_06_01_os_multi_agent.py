import pytest
from stage_06_multi_agent_frontier.os_multi_agent import (
    RaceCoordinator,
    VfsFourZoneStore,
    strip_chain_of_thought_for_independent_review,
)


def test_vfs_four_zone_enforces_immutability_process_isolation_and_worm():
    vfs = VfsFourZoneStore({"policy.md": "VIP 7天无理由退货"})
    assert "7天" in vfs.read_readonly("policy.md")

    with pytest.raises(PermissionError):
        vfs.write_readonly("policy.md", "hacked")

    vfs.write_scratch("worker-a", "draft.json", '{"ok": true}')
    assert vfs.read_scratch("worker-a", "worker-a", "draft.json") == '{"ok": true}'
    with pytest.raises(PermissionError):
        vfs.read_scratch("worker-b", "worker-a", "draft.json")

    env = vfs.append_ipc("worker-a", "reviewer", "draft.json", "corr-1")
    assert env["seq"] == 1

    ref = vfs.write_artifact_worm("final_report.md", "verified")
    assert ref == "/artifacts/final_report.md"
    with pytest.raises(PermissionError):
        vfs.write_artifact_worm("final_report.md", "tampered")

    # Canonical artifact handle returned by write_artifact_worm must be accepted by append_ipc
    ipc_art = vfs.append_ipc("worker-a", "coordinator", ref, "corr-2")
    assert ipc_art["vfs_ref"] == "/artifacts/final_report.md"

    # Security: null bytes and Windows drive prefixes blocked
    for bad in ("C:/Windows/win.ini", "C:secret.txt", "policy.md\x00.txt"):
        with pytest.raises(PermissionError):
            vfs.write_scratch("worker-a", bad, "x")


def test_independent_reviewer_strips_prior_cot_and_race_cascade_leaves_zero_orphans():
    clean = strip_chain_of_thought_for_independent_review({
        "reasoning_content": "我认为应该全额免单...",
        "prior_cot": "step1...",
        "artifact": "refund_amount=199",
        "evidence": "db_row_id=42",
        "messages": [{"role": "assistant", "reasoning_content": "nested secret", "content": "ok"}],
    })
    assert "reasoning_content" not in clean and "prior_cot" not in clean
    assert "reasoning_content" not in clean["messages"][0]
    assert clean["artifact"] == "refund_amount=199"

    coord = RaceCoordinator()
    coord.spawn(["worker-price", "worker-policy", "worker-fraud"])
    res = coord.claim_win_and_cascade_cancel("worker-policy", unresponsive_ids={"worker-fraud"})
    assert res["accepted"] is True
    assert res["orphans"] == 0
    assert coord.workers["worker-policy"] == "completed_winner"
    assert coord.workers["worker-price"] == "cancelled_sigterm"
    assert coord.workers["worker-fraud"] == "killed_sigkill"

    with pytest.raises(RuntimeError):
        coord.spawn(["late-orphan"])

    second = coord.claim_win_and_cascade_cancel("worker-price")
    assert second["accepted"] is False
