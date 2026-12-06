from __future__ import annotations

import posixpath
import re
from dataclasses import dataclass, field
from typing import Any

_WIN_DRIVE_RE = re.compile(r"^[A-Za-z]:")
_CANONICAL_ZONE_PREFIXES = ("/readonly/", "/scratch/", "/artifacts/")
_COT_BLOCKED_KEYS = frozenset({"reasoning_content", "prior_cot", "thinking", "internal_scratchpad"})


class VfsFourZoneStore:
    """OS-isomorphic 4-zone VFS (/readonly, /scratch/<worker>, /ipc, /artifacts WORM)."""

    def __init__(self, readonly_files: dict[str, str] | None = None) -> None:
        self._readonly: dict[str, str] = {
            self._clean_rel(k): v for k, v in (readonly_files or {}).items()
        }
        self._scratch: dict[str, dict[str, str]] = {}
        self._ipc: list[dict[str, Any]] = []
        self._artifacts: dict[str, str] = {}

    @staticmethod
    def _clean_rel(path: str) -> str:
        if "\x00" in path:
            raise PermissionError("Null byte in VFS path blocked.")
        raw = path.strip().replace("\\", "/")
        if not raw or raw.startswith("/") or _WIN_DRIVE_RE.match(raw) or ":" in raw or ".." in raw.split("/"):
            raise PermissionError(f"Unsafe VFS path blocked: {path!r}")
        norm = posixpath.normpath(raw)
        if norm in (".", "..") or norm.startswith("../") or norm.startswith("/"):
            raise PermissionError(f"Normalized VFS traversal blocked: {path!r}")
        return norm

    @classmethod
    def _clean_vfs_ref(cls, ref: str) -> str:
        raw = ref.strip().replace("\\", "/")
        for prefix in _CANONICAL_ZONE_PREFIXES:
            if raw.startswith(prefix):
                return prefix + cls._clean_rel(raw[len(prefix) :])
        return cls._clean_rel(raw)

    def read_readonly(self, rel_path: str) -> str:
        key = self._clean_rel(rel_path)
        if key not in self._readonly:
            raise FileNotFoundError(key)
        return self._readonly[key]

    def write_readonly(self, rel_path: str, _content: str) -> None:
        raise PermissionError(f"/readonly zone is immutable: {rel_path}")

    def write_scratch(self, worker_id: str, rel_path: str, content: str) -> None:
        key = self._clean_rel(rel_path)
        self._scratch.setdefault(worker_id, {})[key] = content

    def read_scratch(self, requester_worker_id: str, owner_worker_id: str, rel_path: str) -> str:
        if requester_worker_id != owner_worker_id:
            raise PermissionError(
                f"Cross-process scratch access denied: '{requester_worker_id}' cannot read '{owner_worker_id}'"
            )
        key = self._clean_rel(rel_path)
        bucket = self._scratch.get(owner_worker_id, {})
        if key not in bucket:
            raise FileNotFoundError(key)
        return bucket[key]

    def append_ipc(self, sender: str, recipient: str, vfs_ref: str, correlation_id: str) -> dict[str, Any]:
        envelope = {
            "seq": len(self._ipc) + 1,
            "sender": sender,
            "recipient": recipient,
            "vfs_ref": self._clean_vfs_ref(vfs_ref),
            "correlation_id": correlation_id,
        }
        self._ipc.append(envelope)
        return dict(envelope)

    def write_artifact_worm(self, rel_path: str, content: str) -> str:
        key = self._clean_rel(rel_path)
        if key in self._artifacts:
            raise PermissionError(f"/artifacts is WORM (write-once): cannot overwrite '{key}'")
        self._artifacts[key] = content
        return f"/artifacts/{key}"


def strip_chain_of_thought_for_independent_review(payload: Any) -> Any:
    """Recursively strip prior reasoning/CoT fields so an independent Reviewer evaluates only artifacts & evidence."""
    if isinstance(payload, dict):
        return {
            k: strip_chain_of_thought_for_independent_review(v)
            for k, v in payload.items()
            if str(k).lower() not in _COT_BLOCKED_KEYS
        }
    if isinstance(payload, list):
        return [strip_chain_of_thought_for_independent_review(item) for item in payload]
    if isinstance(payload, tuple):
        return tuple(strip_chain_of_thought_for_independent_review(item) for item in payload)
    return payload


@dataclass
class RaceCoordinator:
    """First-winner atomic lock + SIGTERM -> SIGKILL cascade cancellation with zero orphan workers."""

    workers: dict[str, str] = field(default_factory=dict)
    winner: str | None = None
    signals: list[str] = field(default_factory=list)

    def spawn(self, worker_ids: list[str]) -> None:
        if self.winner is not None:
            raise RuntimeError(f"Cannot spawn workers after winner '{self.winner}' has locked the race.")
        for wid in worker_ids:
            if not wid or not wid.strip():
                raise ValueError("Worker ID must be non-empty")
            self.workers[wid] = "running"

    def claim_win_and_cascade_cancel(self, winner_id: str, unresponsive_ids: set[str] | None = None) -> dict[str, Any]:
        if winner_id not in self.workers:
            raise ValueError(f"Unknown worker: {winner_id}")
        if self.winner is not None:
            actual_orphans = sum(1 for st in self.workers.values() if st == "running")
            return {"accepted": False, "winner": self.winner, "orphans": actual_orphans}
        if self.workers[winner_id] != "running":
            raise RuntimeError(f"Worker '{winner_id}' is not running (state={self.workers[winner_id]}).")

        unresponsive = unresponsive_ids or set()
        self.winner = winner_id
        self.workers[winner_id] = "completed_winner"
        self.signals.append(f"LOCK:{winner_id}")

        for wid in sorted(self.workers):
            if wid == winner_id or self.workers[wid] != "running":
                continue
            self.signals.append(f"SIGTERM:{wid}")
            if wid in unresponsive:
                self.signals.append(f"SIGKILL:{wid}")
                self.workers[wid] = "killed_sigkill"
            else:
                self.workers[wid] = "cancelled_sigterm"

        orphans = sum(1 for st in self.workers.values() if st == "running")
        return {"accepted": True, "winner": winner_id, "orphans": orphans, "signals": list(self.signals)}
