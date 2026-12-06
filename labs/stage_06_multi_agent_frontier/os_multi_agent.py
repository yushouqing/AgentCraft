from __future__ import annotations

import posixpath
from dataclasses import dataclass, field
from typing import Any


class VfsFourZoneStore:
    """OS-isomorphic 4-zone VFS (/readonly, /scratch/<worker>, /ipc, /artifacts WORM)."""

    def __init__(self, readonly_files: dict[str, str] | None = None) -> None:
        self._readonly: dict[str, str] = dict(readonly_files or {})
        self._scratch: dict[str, dict[str, str]] = {}
        self._ipc: list[dict[str, Any]] = []
        self._artifacts: dict[str, str] = {}

    @staticmethod
    def _clean_rel(path: str) -> str:
        raw = path.strip().replace("\\", "/")
        if not raw or raw.startswith("/") or ".." in raw.split("/"):
            raise PermissionError(f"Unsafe VFS path blocked: {path!r}")
        norm = posixpath.normpath(raw)
        if norm in (".", "..") or norm.startswith("../"):
            raise PermissionError(f"Normalized VFS traversal blocked: {path!r}")
        return norm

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
        return self._scratch.get(owner_worker_id, {})[key]

    def append_ipc(self, sender: str, recipient: str, vfs_ref: str, correlation_id: str) -> dict[str, Any]:
        envelope = {
            "seq": len(self._ipc) + 1,
            "sender": sender,
            "recipient": recipient,
            "vfs_ref": self._clean_rel(vfs_ref),
            "correlation_id": correlation_id,
        }
        self._ipc.append(envelope)
        return envelope

    def write_artifact_worm(self, rel_path: str, content: str) -> str:
        key = self._clean_rel(rel_path)
        if key in self._artifacts:
            raise PermissionError(f"/artifacts is WORM (write-once): cannot overwrite '{key}'")
        self._artifacts[key] = content
        return f"/artifacts/{key}"


def strip_chain_of_thought_for_independent_review(payload: dict[str, Any]) -> dict[str, Any]:
    """Strip prior reasoning/CoT fields so an independent Reviewer evaluates only artifacts & evidence."""
    blocked = {"reasoning_content", "prior_cot", "thinking", "internal_scratchpad"}
    return {k: v for k, v in payload.items() if k not in blocked}


@dataclass
class RaceCoordinator:
    """First-winner atomic lock + SIGTERM -> SIGKILL cascade cancellation with zero orphan workers."""

    workers: dict[str, str] = field(default_factory=dict)
    winner: str | None = None
    signals: list[str] = field(default_factory=list)

    def spawn(self, worker_ids: list[str]) -> None:
        for wid in worker_ids:
            self.workers[wid] = "running"

    def claim_win_and_cascade_cancel(self, winner_id: str, unresponsive_ids: set[str] | None = None) -> dict[str, Any]:
        if winner_id not in self.workers:
            raise ValueError(f"Unknown worker: {winner_id}")
        if self.winner is not None:
            return {"accepted": False, "winner": self.winner, "orphans": 0}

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
