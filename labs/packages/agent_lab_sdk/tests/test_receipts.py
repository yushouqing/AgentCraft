import pytest
from agent_lab_sdk.receipts import build_receipt, verify_receipt


def test_receipt_hash_roundtrip_and_tamper_detection():
    receipt = build_receipt(
        lab_id="lab-02-04",
        passed=3,
        total=3,
        test_names=["test_b", "test_a", "test_c"],
        verified_at="2026-12-06T06:00:00Z",
    )
    assert receipt["schemaVersion"] == 1
    assert receipt["labId"] == "lab-02-04"
    assert receipt["testNames"] == ["test_a", "test_b", "test_c"]
    assert len(receipt["receiptHash"]) == 64
    assert verify_receipt(receipt) is True

    tampered = dict(receipt)
    tampered["passed"] = 99
    assert verify_receipt(tampered) is False


def test_build_receipt_rejects_partial_or_zero_pass():
    with pytest.raises(ValueError):
        build_receipt(lab_id="lab-02-04", passed=1, total=3, test_names=["t1"])
    with pytest.raises(ValueError):
        build_receipt(lab_id="lab-02-04", passed=0, total=0, test_names=[])
