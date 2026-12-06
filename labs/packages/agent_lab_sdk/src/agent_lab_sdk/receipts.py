from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Any

RECEIPT_SCHEMA_VERSION = 1


def compute_receipt_hash(
    schema_version: int,
    lab_id: str,
    passed: int,
    total: int,
    test_names: list[str],
    verified_at: str,
) -> str:
    sorted_names = sorted(str(n) for n in test_names)
    canonical = f"{schema_version}|{lab_id}|{passed}|{total}|{','.join(sorted_names)}|{verified_at}"
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def build_receipt(
    lab_id: str,
    passed: int,
    total: int,
    test_names: list[str],
    verified_at: str | None = None,
) -> dict[str, Any]:
    if not lab_id or not lab_id.strip():
        raise ValueError("lab_id must be non-empty")
    if total <= 0 or passed != total:
        raise ValueError(f"Receipt requires all assertions to pass ({passed}/{total})")

    sorted_names = sorted(str(n) for n in test_names)
    ts = verified_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    digest = compute_receipt_hash(RECEIPT_SCHEMA_VERSION, lab_id, passed, total, sorted_names, ts)
    return {
        "schemaVersion": RECEIPT_SCHEMA_VERSION,
        "labId": lab_id,
        "passed": passed,
        "total": total,
        "testNames": sorted_names,
        "verifiedAt": ts,
        "receiptHash": digest,
    }


def verify_receipt(receipt: dict[str, Any]) -> bool:
    try:
        schema_version = int(receipt["schemaVersion"])
        lab_id = str(receipt["labId"])
        passed = int(receipt["passed"])
        total = int(receipt["total"])
        test_names = list(receipt["testNames"])
        verified_at = str(receipt["verifiedAt"])
        claimed_hash = str(receipt["receiptHash"])
    except (KeyError, TypeError, ValueError):
        return False

    if schema_version != RECEIPT_SCHEMA_VERSION or total <= 0 or passed != total:
        return False
    expected = compute_receipt_hash(schema_version, lab_id, passed, total, test_names, verified_at)
    return expected == claimed_hash
