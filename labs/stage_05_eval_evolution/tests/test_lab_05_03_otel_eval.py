from stage_05_eval_evolution.otel_eval_runner import (
    OtelGenAiTracer,
    exact_mcnemar_p_value,
    run_dual_eval_matrix,
)


def test_otel_genai_tracer_records_semantic_spans_and_total_cost():
    tracer = OtelGenAiTracer("trace-eval-01")
    tracer.record_llm_span("span-1", "claude-sonnet-4", 1200, 300, 420.0, cost_usd=0.0081)
    tracer.record_llm_span("span-2", "claude-sonnet-4", 1500, 220, 310.0, parent_span_id="span-1", cost_usd=0.0078)
    assert len(tracer.spans) == 2
    assert tracer.spans[1].parent_span_id == "span-1"
    assert tracer.spans[0].attributes["gen_ai.usage.input_tokens"] == 1200
    assert tracer.total_cost_usd() == 0.0159


def test_exact_mcnemar_separates_noise_from_true_gain():
    # 12 discordant pairs (8 vs 4) -> p ~ 0.3877 (not significant)
    old_noisy = [False] * 8 + [True] * 4 + [True] * 8
    new_noisy = [True] * 8 + [False] * 4 + [True] * 8
    res_noisy = exact_mcnemar_p_value(old_noisy, new_noisy)
    assert res_noisy["b"] == 8 and res_noisy["c"] == 4
    assert res_noisy["significant"] is False

    # 16 discordant pairs (14 vs 2) -> p ~ 0.0042 (significant)
    old_sig = [False] * 14 + [True] * 2 + [True] * 4
    new_sig = [True] * 14 + [False] * 2 + [True] * 4
    res_sig = exact_mcnemar_p_value(old_sig, new_sig)
    assert res_sig["significant"] is True


def test_dual_eval_matrix_keeps_significant_harness_and_rejects_noisy_model_swap():
    tracer = OtelGenAiTracer("trace-matrix")
    tracer.record_llm_span("s1", "model-a", 800, 120, 210.0, cost_usd=0.004)
    # Full harness passes 18/20; ablated harness drops to 4/20 (b=14, c=0 -> significant!)
    baseline = [True] * 18 + [False] * 2
    ablated = [True] * 4 + [False] * 16
    # Candidate model swap only moves 19/20 vs 18/20 (b=1, c=0 -> p=1.0, noisy!)
    swapped = [True] * 19 + [False] * 1

    report = run_dual_eval_matrix(baseline, ablated, swapped, tracer)
    assert report.ablation_p_value < 0.001
    assert report.model_swap_p_value > 0.05
    assert report.recommendation == "KEEP_HARNESS_COMPONENT_REJECT_NOISY_MODEL_SWAP"
    assert report.spans_recorded == 1

    # Both significant -> combined recommendation
    base_mid = [True] * 10 + [False] * 10
    ablated_low = [False] * 20
    swapped_high = [True] * 20
    both = run_dual_eval_matrix(base_mid, ablated_low, swapped_high, tracer)
    assert both.recommendation == "KEEP_HARNESS_AND_PROMOTE_CANDIDATE_MODEL"

    # Significant model regression -> explicit rejection
    swapped_bad = [False] * 20
    reg = run_dual_eval_matrix(base_mid, base_mid, swapped_bad, tracer)
    assert reg.recommendation == "REJECT_REGRESSING_CANDIDATE_MODEL"
