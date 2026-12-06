from __future__ import annotations

import re
from pathlib import Path
from typing import Callable


class SevenToolKernel:
    """Minimal production 7-tool Coding Agent filesystem kernel with workspace confinement and strict edit fidelity."""

    def __init__(self, workspace_root: Path, max_read_lines: int = 200) -> None:
        if max_read_lines < 2:
            raise ValueError("max_read_lines must be >= 2")
        self.workspace_root = workspace_root.resolve()
        self.max_read_lines = max_read_lines

    def _resolve_safe(self, rel_path: str) -> Path:
        if not rel_path or not rel_path.strip():
            raise ValueError("Path must be non-empty")
        candidate = (self.workspace_root / rel_path).resolve()
        try:
            candidate.relative_to(self.workspace_root)
        except ValueError as exc:
            raise PermissionError(f"Workspace escape blocked: {rel_path}") from exc
        return candidate

    def read_file(self, rel_path: str, start_line: int = 1, end_line: int | None = None) -> dict:
        if start_line < 1:
            raise ValueError("start_line must be >= 1")
        path = self._resolve_safe(rel_path)
        if not path.is_file():
            return {"ok": False, "error": "FILE_NOT_FOUND", "path": rel_path}
        lines = path.read_text(encoding="utf-8").splitlines()
        stop = len(lines) if end_line is None else min(len(lines), end_line)
        selected = lines[start_line - 1 : stop]
        truncated = False
        if len(selected) > self.max_read_lines:
            half = self.max_read_lines // 2
            head = selected[:half]
            tail = selected[-half:]
            omitted = len(selected) - len(head) - len(tail)
            numbered = [f"{start_line + i} | {line}" for i, line in enumerate(head)]
            numbered.append(f"... [TRUNCATED {omitted} lines] ...")
            tail_start = start_line + len(selected) - len(tail)
            numbered.extend(f"{tail_start + i} | {line}" for i, line in enumerate(tail))
            truncated = True
        else:
            numbered = [f"{start_line + i} | {line}" for i, line in enumerate(selected)]
        return {
            "ok": True,
            "path": rel_path,
            "total_lines": len(lines),
            "truncated": truncated,
            "content": "\n".join(numbered),
        }

    def write_file(
        self,
        rel_path: str,
        content: str,
        post_write_check: Callable[[Path, str], tuple[bool, str]] | None = None,
    ) -> dict:
        path = self._resolve_safe(rel_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

        lint_ok = True
        lint_message = "ok"
        if post_write_check is not None:
            lint_ok, lint_message = post_write_check(path, content)
        elif path.suffix == ".py":
            try:
                compile(content, str(path), "exec")
            except SyntaxError as err:
                lint_ok = False
                lint_message = f"SyntaxError at line {err.lineno}: {err.msg}"

        return {"ok": True, "path": rel_path, "lint_ok": lint_ok, "lint_message": lint_message}

    def edit_file(self, rel_path: str, old_str: str, new_str: str) -> dict:
        if not old_str:
            return {"ok": False, "error": "EMPTY_OLD_STR"}
        path = self._resolve_safe(rel_path)
        if not path.is_file():
            return {"ok": False, "error": "FILE_NOT_FOUND"}
        original = path.read_text(encoding="utf-8")
        occurrences = original.count(old_str)
        if occurrences == 0:
            return {
                "ok": False,
                "error": "EXACT_MATCH_FAILED",
                "actionable_hint": "old_str was not found verbatim; re-read the file before editing.",
            }
        if occurrences > 1:
            return {
                "ok": False,
                "error": "AMBIGUOUS_MATCH",
                "matches": occurrences,
                "actionable_hint": "Provide more surrounding context so old_str matches uniquely.",
            }
        updated = original.replace(old_str, new_str, 1)
        path.write_text(updated, encoding="utf-8")
        return {"ok": True, "path": rel_path, "replaced": 1}

    def glob_files(self, pattern: str) -> list[str]:
        results: list[str] = []
        for p in sorted(self.workspace_root.glob(pattern)):
            if p.is_file():
                try:
                    rel = p.resolve().relative_to(self.workspace_root)
                    results.append(rel.as_posix())
                except ValueError:
                    continue
        return results

    def grep_files(self, regex_pattern: str, glob_pattern: str = "**/*") -> list[dict]:
        rx = re.compile(regex_pattern)
        hits: list[dict] = []
        for rel in self.glob_files(glob_pattern):
            text = (self.workspace_root / rel).read_text(encoding="utf-8", errors="ignore")
            for idx, line in enumerate(text.splitlines(), start=1):
                if rx.search(line):
                    hits.append({"path": rel, "line": idx, "text": line})
        return hits
