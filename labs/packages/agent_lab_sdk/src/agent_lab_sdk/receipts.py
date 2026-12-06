from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Any

RECEIPT_SCHEMA_VERSION = 1


def _is_strict_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_valid_iso_timestamp(value: str) -> bool:
    if not isinstance(value, str) or not value.strip() or "T" not in value:
        return False
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return dt.tzinfo is not None
    except ValueError:
        return False


def _validate_test_names(test_names: Any, expected_total: int) -> list[str]:
    if not isinstance(test_names, list):
        raise ValueError("test_names must be a list of non-empty strings")
    cleaned: list[str] = []
    for item in test_names:
        if not isinstance(item, str) or not item.strip() or "|" in item or "," in item:
            raise ValueError(f"Invalid test name: {item!r}")
        cleaned.append(item)
    if len(cleaned) != expected_total:
        raise ValueError(f"len(test_names) ({len(cleaned)}) must equal total ({expected_total})")
    if len(set(cleaned)) != len(cleaned):
        raise ValueError("test_names must not contain duplicates")
    return sorted(cleaned)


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
    if not isinstance(lab_id, str) or not lab_id.strip() or lab_id != lab_id.strip() or "|" in lab_id:
        raise ValueError("lab_id must be a trimmed non-empty string without '|'")
    if not _is_strict_int(passed) or not _is_strict_int(total):
        raise ValueError("passed and total must be integers")
    if total <= 0 or passed != total:
        raise ValueError(f"Receipt requires all assertions to pass ({passed}/{total})")

    sorted_names = _validate_test_names(test_names, total)
    ts = verified_at if verified_at is not None else datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if not _is_valid_iso_timestamp(ts) or "|" in ts:
        raise ValueError(f"verified_at must be a valid timezone-aware ISO-8601 timestamp: {ts!r}")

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
    if not isinstance(receipt, dict):
        return False
    try:
        schema_version = receipt["schemaVersion"]
        lab_id = receipt["labId"]
        passed = receipt["passed"]
        total = receipt["total"]
        test_names = receipt["testNames"]
        verified_at = receipt["verifiedAt"]
        claimed_hash = receipt["receiptHash"]
    except KeyError:
        return False

    if not (_is_strict_int(schema_version) and _is_strict_int(passed) and _is_strict_int(total)):
        return False
    if schema_version != RECEIPT_SCHEMA_VERSION or total <= 0 or passed != total:
        return False
    if not isinstance(lab_id, str) or not lab_id.strip() or lab_id != lab_id.strip() or "|" in lab_id:
        return False
    if not isinstance(verified_at, str) or not _is_valid_iso_timestamp(verified_at) or "|" in verified_at:
        return False
    if not isinstance(claimed_hash, str) or len(claimed_hash) != 64:
        return False
    try:
        sorted_names = _validate_test_names(test_names, total)
    except ValueError:
        return False

    expected = compute_receipt_hash(schema_version, lab_id, passed, total, sorted_names, verified_at)
    return expected.lower() == claimed_hash.lower()
