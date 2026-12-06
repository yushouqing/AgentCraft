from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Callable

_PHONE_RE = re.compile(r"\b1[3-9]\d{9}\b")
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
_ID_CARD_RE = re.compile(r"\b\d{17}[\dXx]\b")


def redact_pii_hybrid(
    text: str,
    local_ner_fn: Callable[[str], list[str]] | None = None,
) -> tuple[str, int]:
    """Two-stage local PII redaction: deterministic regex coarse pass + local small-model NER pass."""
    count = 0
    for pattern, token in (
        (_PHONE_RE, "[PII_PHONE]"),
        (_EMAIL_RE, "[PII_EMAIL]"),
        (_ID_CARD_RE, "[PII_ID]"),
    ):
        text, n = pattern.subn(token, text)
        count += n

    if local_ner_fn is not None:
        for entity in local_ner_fn(text):
            if entity and entity in text:
                text = text.replace(entity, "[PII_NAME]")
                count += 1
    return text, count


@dataclass
class DualLayerMemory:
    """Resident Advanced JSON Cards + on-demand contextual raw dialogue retrieval."""

    cards: list[dict[str, str]] = field(default_factory=list)
    raw_chunks: list[dict[str, str]] = field(default_factory=list)

    def proactive_alerts(self, event_date: str) -> list[str]:
        alerts: list[str] = []
        for card in self.cards:
            expiry = card.get("expiry_date")
            if expiry and expiry < event_date:
                alerts.append(
                    f"主动预警：{card.get('entity', '证件')} 将于 {expiry} 过期，早于行程日期 {event_date}！"
                )
        return alerts

    def retrieve_detail(self, query: str) -> list[str]:
        q = query.lower()
        return [
            f"[{c['context_prefix']}] {c['text']}"
            for c in self.raw_chunks
            if q in c["context_prefix"].lower() or q in c["text"].lower()
        ]
