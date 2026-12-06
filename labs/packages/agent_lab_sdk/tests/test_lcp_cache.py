from agent_lab_sdk.lcp_cache import LcpCacheTracker


def test_stable_prefix_hits_cache_on_second_turn():
    tracker = LcpCacheTracker()
    m1 = [
        {"role": "system", "content": "You are ShopPilot. Always verify order IDs."},
        {"role": "user", "content": "Check ORD-1001"},
    ]
    r1 = tracker.evaluate(m1)
    assert r1.cached_tokens == 0
    assert r1.total_tokens > 0
    assert r1.uncached_tokens == r1.total_tokens

    m2 = m1 + [
        {"role": "assistant", "content": "Checking..."},
        {"role": "user", "content": "Thanks"},
    ]
    r2 = tracker.evaluate(m2)
    assert r2.cached_tokens == r1.total_tokens
    assert r2.cache_hit_ratio > 0.5
    assert r2.divergence_index == r1.total_tokens
    assert len(r2.segment_breakdown) == 4


def test_dynamic_timestamp_in_system_prompt_destroys_cache():
    tracker = LcpCacheTracker()
    r1 = tracker.evaluate([
        {"role": "system", "content": "Now: 2026-12-06 10:00:01. You are ShopPilot."},
        {"role": "user", "content": "Hi"},
    ])
    r2 = tracker.evaluate([
        {"role": "system", "content": "Now: 2026-12-06 10:00:05. You are ShopPilot."},
        {"role": "user", "content": "Hi"},
        {"role": "assistant", "content": "Hello"},
    ])
    assert r1.total_tokens > 0
    assert r2.cached_tokens < 10
    assert r2.cache_hit_ratio < 0.5
