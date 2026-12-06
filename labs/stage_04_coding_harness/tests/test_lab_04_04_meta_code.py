from datetime import datetime, timedelta, timezone
import pytest
from stage_04_coding_harness.meta_code_artifacts import (
    OrderTruth,
    ServerTruthRefundVerifier,
    TenantScopedDataAccess,
    build_sql_artifact,
    validate_a2ui_card,
)


def test_server_truth_verifier_never_trusts_llm_claimed_amount_or_expired_window():
    now = datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)
    orders = {
        "ORD-1": OrderTruth("ORD-1", "tenant_a", 199.0, now - timedelta(days=2)),
        "ORD-OLD": OrderTruth("ORD-OLD", "tenant_a", 500.0, now - timedelta(days=15)),
    }
    verifier = ServerTruthRefundVerifier(orders, clock_fn=lambda: now, return_window_days=7)

    res = verifier.evaluate_refund("ORD-1", "tenant_a", llm_claimed_amount=9999.0)
    assert res["approved"] is True
    assert res["authoritative_amount"] == 199.0
    assert res["amount_mismatch_detected"] is True

    expired = verifier.evaluate_refund("ORD-OLD", "tenant_a", llm_claimed_amount=500.0)
    assert expired["approved"] is False and expired["reason"] == "RETURN_WINDOW_EXPIRED"

    cross_tenant = verifier.evaluate_refund("ORD-1", "tenant_b", llm_claimed_amount=199.0)
    assert cross_tenant["approved"] is False


def test_sql_artifact_routes_large_rows_out_of_band_and_blocks_mutations():
    rows = [{"order_id": f"ORD-{i}", "amount": i * 10} for i in range(100)]
    art = build_sql_artifact("SELECT order_id, amount FROM orders", rows, llm_preview_limit=3)
    assert art["llmSummary"]["totalRows"] == 100
    assert len(art["llmSummary"]["previewRows"]) == 3
    assert art["llmSummary"]["truncatedForLlm"] is True
    assert len(art["uiPayload"]["rows"]) == 100

    with pytest.raises(ValueError):
        build_sql_artifact("DELETE FROM orders WHERE 1=1", [])
    with pytest.raises(ValueError):
        build_sql_artifact("SELECT * FROM orders; DROP TABLE orders", [])


def test_a2ui_validator_and_tenant_data_layer_pushdown():
    ok, _ = validate_a2ui_card({"component": "MetricCard", "props": {"title": "7日退货率", "value": "2.4%"}})
    assert ok is True

    xss_ok, _ = validate_a2ui_card(
        {"component": "AlertBanner", "props": {"text": "<script>alert(1)</script>"}}
    )
    assert xss_ok is False

    evt_ok, _ = validate_a2ui_card(
        {"component": "MetricCard", "props": {"onClick": "steal()"}}
    )
    assert evt_ok is False

    dao = TenantScopedDataAccess([
        {"tenant_id": "t1", "order": "A"},
        {"tenant_id": "t2", "order": "B-SECRET"},
    ])
    # Even if AI-generated predicate tries to match everything (lambda r: True), tenant isolation holds
    rows = dao.query_for_tenant("t1", lambda _r: True)
    assert [r["order"] for r in rows] == ["A"]
