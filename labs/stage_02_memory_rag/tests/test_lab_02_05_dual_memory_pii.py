from stage_02_memory_rag.dual_memory_pii import DualLayerMemory, redact_pii_hybrid


def test_hybrid_pii_redaction_clears_phone_email_id_and_local_ner_name():
    raw = "客户张伟手机 13812345678，邮箱 zhangwei@example.com，身份证 11010119900101123X 申请退款。"
    clean, count = redact_pii_hybrid(raw, local_ner_fn=lambda s: ["张伟"] if "张伟" in s else [])
    assert count == 4
    assert "13812345678" not in clean
    assert "zhangwei@example.com" not in clean
    assert "11010119900101123X" not in clean
    assert "张伟" not in clean


def test_dual_layer_memory_proactive_service_and_contextual_lookup():
    mem = DualLayerMemory(
        cards=[{"entity": "护照", "person": "王明", "expiry_date": "2026-11-01"}],
        raw_chunks=[
            {
                "context_prefix": "2026-09 客户王明购买 MacBook Pro 延保合同",
                "text": "该设备享受 3 年上门换新服务。",
            }
        ],
    )
    alerts = mem.proactive_alerts("2026-12-20")
    assert len(alerts) == 1 and "护照" in alerts[0]

    details = mem.retrieve_detail("MacBook")
    assert len(details) == 1 and "上门换新" in details[0]
