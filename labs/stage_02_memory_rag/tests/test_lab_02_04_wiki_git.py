from stage_02_memory_rag.wiki_git_governance import (
    KnowledgeDoc,
    audit_bidirectional_links,
    retrieve_with_tenant_isolation,
    validate_heterogeneous_pr_review,
)


def test_bidirectional_wiki_links_detect_dangling_and_one_way():
    healthy = {
        "refund_policy": "详见 [[vip_rules]] 与 [[index]]",
        "vip_rules": "参考 [[refund_policy]]",
        "index": "目录：[[refund_policy]]",
    }
    assert audit_bidirectional_links(healthy) == []

    broken = {
        "refund_policy": "详见 [[vip_rules]] 与 [[missing_doc]]",
        "vip_rules": "无反向链接",
    }
    errs = audit_bidirectional_links(broken)
    assert "dangling:refund_policy->missing_doc" in errs
    assert "one_way:refund_policy->vip_rules" in errs


def test_tenant_rbac_is_pushed_to_retrieval_layer():
    docs = [
        KnowledgeDoc("d1", "tenant_a", "VIP 退款额度 5000 元"),
        KnowledgeDoc("d2", "tenant_b", "VIP 退款额度 99999 元（机密）"),
    ]
    hits = retrieve_with_tenant_isolation(docs, tenant_id="tenant_a", query="VIP")
    assert [d.doc_id for d in hits] == ["d1"]


def test_heterogeneous_pr_review_blocks_same_family():
    ok_same, _ = validate_heterogeneous_pr_review("claude", "claude", approved=True)
    assert ok_same is False
    ok_empty, _ = validate_heterogeneous_pr_review("  ", "gpt", approved=True)
    assert ok_empty is False
    ok_cross, _ = validate_heterogeneous_pr_review("claude", "gpt", approved=True)
    assert ok_cross is True
