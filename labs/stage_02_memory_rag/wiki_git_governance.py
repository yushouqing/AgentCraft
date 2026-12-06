from __future__ import annotations

import re
from dataclasses import dataclass

_WIKI_LINK_RE = re.compile(r"\[\[([a-zA-Z0-9_\-/]+)\]\]")


@dataclass(frozen=True)
class KnowledgeDoc:
    doc_id: str
    tenant_id: str
    content: str


def audit_bidirectional_links(docs: dict[str, str]) -> list[str]:
    """Return errors for dangling [[links]] or missing reciprocal backlinks."""
    errors: list[str] = []
    links_by_doc: dict[str, set[str]] = {
        doc_id: set(_WIKI_LINK_RE.findall(body)) for doc_id, body in docs.items()
    }
    for src, targets in links_by_doc.items():
        for dst in sorted(targets):
            if dst not in docs:
                errors.append(f"dangling:{src}->{dst}")
            elif src not in links_by_doc[dst]:
                errors.append(f"one_way:{src}->{dst}")
    return errors


def retrieve_with_tenant_isolation(
    docs: list[KnowledgeDoc],
    tenant_id: str,
    query: str,
) -> list[KnowledgeDoc]:
    """Push tenant RBAC down to the retrieval layer before any LLM sees the text."""
    q = query.lower()
    return [d for d in docs if d.tenant_id == tenant_id and q in d.content.lower()]


def validate_heterogeneous_pr_review(proposer_family: str, reviewer_family: str, approved: bool) -> tuple[bool, str]:
    """Enforce cross-family Proposer-Reviewer governance on knowledge PRs."""
    prop = proposer_family.strip().lower()
    rev = reviewer_family.strip().lower()
    if not prop or not rev:
        return False, "Both proposer_family and reviewer_family must be non-empty."
    if prop == rev:
        return False, "Reviewer must belong to a different model family than Proposer."
    if not approved:
        return False, "Reviewer rejected knowledge PR."
    return True, "Approved by heterogeneous reviewer."
