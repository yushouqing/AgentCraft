from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class GenAiSpan:
    trace_id: str
    span_id: str
    parent_span_id: str | None
    name: str
    attributes: dict[str, Any]
    duration_ms: float


class OtelGenAiTracer:
    """Lightweight OpenTelemetry GenAI semantic conventions span collector."""

    def __init__(self, trace_id: str = "trace-shoppilot-001") -> None:
        self.trace_id = trace_id
        self.spans: list[GenAiSpan] = []

    def record_llm_span(
        self,
        span_id: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        duration_ms: float,
        parent_span_id: str | None = None,
        cost_usd: float = 0.0,
    ) -> GenAiSpan:
        span = GenAiSpan(
            trace_id=self.trace_id,
            span_id=span_id,
            parent_span_id=parent_span_id,
            name="gen_ai.chat",
            attributes={
                "gen_ai.system": "agentcraft",
                "gen_ai.request.model": model,
                "gen_ai.usage.input_tokens": input_tokens,
                "gen_ai.usage.output_tokens": output_tokens,
                "gen_ai.cost.usd": round(cost_usd, 6),
            },
            duration_ms=duration_ms,
        )
        self.spans.append(span)
        return span

    def total_cost_usd(self) -> float:
        return round(sum(float(s.attributes.get("gen_ai.cost.usd", 0.0)) for s in self.spans), 6)


def exact_mcnemar_p_value(baseline: list[bool], candidate: list[bool]) -> dict[str, Any]:
    if len(baseline) != len(candidate) or len(baseline) == 0:
        raise ValueError("baseline and candidate must be non-empty lists of equal length")
    b = sum(1 for old, new in zip(baseline, candidate) if (not old) and new)
    c = sum(1 for old, new in zip(baseline, candidate) if old and (not new))
    n = b + c
    if n == 0:
        return {"b": 0, "c": 0, "p_value": 1.0, "significant": False}
    k = min(b, c)
    if k * 2 >= n:
        p_val = 1.0
    else:
        log_n_fact = math.lgamma(n + 1)
        n_log2 = n * math.log(2.0)
        tail = sum(
            math.exp(log_n_fact - math.lgamma(i + 1) - math.lgamma(n - i + 1) - n_log2)
            for i in range(k + 1)
        )
        p_val = min(1.0, 2.0 * tail)
    return {"b": b, "c": c, "p_value": p_val, "significant": p_val < 0.05}


@dataclass
class DualEvalMatrixReport:
    ablation_delta: float
    ablation_p_value: float
    model_swap_delta: float
    model_swap_p_value: float
    recommendation: str
    spans_recorded: int = field(default=0)


def run_dual_eval_matrix(
    baseline_harness_outcomes: list[bool],
    ablated_harness_outcomes: list[bool],
    swapped_model_outcomes: list[bool],
    tracer: OtelGenAiTracer,
) -> DualEvalMatrixReport:
    """Compare harness component ablation vs model swap cleanly under paired statistical discipline."""
    ablation_stats = exact_mcnemar_p_value(ablated_harness_outcomes, baseline_harness_outcomes)
    swap_stats = exact_mcnemar_p_value(baseline_harness_outcomes, swapped_model_outcomes)

    base_rate = sum(baseline_harness_outcomes) / len(baseline_harness_outcomes)
    ablated_rate = sum(ablated_harness_outcomes) / len(ablated_harness_outcomes)
    swap_rate = sum(swapped_model_outcomes) / len(swapped_model_outcomes)

    ablation_delta = round(base_rate - ablated_rate, 4)
    swap_delta = round(swap_rate - base_rate, 4)

    ablation_gain = ablation_stats["significant"] and ablation_delta > 0
    swap_gain = swap_stats["significant"] and swap_delta > 0
    swap_regressed = swap_stats["significant"] and swap_delta < 0

    if swap_regressed:
        rec = "REJECT_REGRESSING_CANDIDATE_MODEL"
    elif ablation_gain and swap_gain:
        rec = "KEEP_HARNESS_AND_PROMOTE_CANDIDATE_MODEL"
    elif swap_gain:
        rec = "PROMOTE_CANDIDATE_MODEL"
    elif ablation_gain:
        rec = "KEEP_HARNESS_COMPONENT_REJECT_NOISY_MODEL_SWAP"
    else:
        rec = "HOLD_NO_SIGNIFICANT_GAIN"

    return DualEvalMatrixReport(
        ablation_delta=ablation_delta,
        ablation_p_value=ablation_stats["p_value"],
        model_swap_delta=swap_delta,
        model_swap_p_value=swap_stats["p_value"],
        recommendation=rec,
        spans_recorded=len(tracer.spans),
    )
