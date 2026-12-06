from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Callable

from agent_lab_sdk.receipts import build_receipt

LABS_ROOT = Path(__file__).resolve().parents[4]

LAB_REGISTRY: dict[str, dict[str, str]] = {
    "lab-02-04": {
        "title": "Stage 2 · Markdown 知识库双向链接检查与 Git PR 互审流水线",
        "path": "stage_02_memory_rag/tests/test_lab_02_04_wiki_git.py",
    },
    "lab-02-05": {
        "title": "Stage 2 · 双层记忆架构与本地 PII 隐私脱敏中间件",
        "path": "stage_02_memory_rag/tests/test_lab_02_05_dual_memory_pii.py",
    },
    "lab-03-02": {
        "title": "Stage 3 · 企业级 MCP Server/Client（游标分页、显式截断与按需发现）",
        "path": "stage_03_tools_mcp_async/tests/test_lab_03_02_mcp.py",
    },
    "lab-03-04": {
        "title": "Stage 3 · asyncio 事件驱动异步 Agent（三策略路由与占位符恢复）",
        "path": "stage_03_tools_mcp_async/tests/test_lab_03_04_async_events.py",
    },
}

PytestRunnerFn = Callable[[Path], tuple[bool, list[str]]]


def _default_pytest_runner(test_file: Path) -> tuple[bool, list[str]]:
    proc = subprocess.run(
        [sys.executable, "-m", "pytest", "-v", "--tb=short", str(test_file)],
        cwd=str(LABS_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    passed_tests: list[str] = []
    for line in proc.stdout.splitlines():
        if " PASSED" in line:
            node_id = line.split(" PASSED", 1)[0].strip()
            passed_tests.append(node_id.split("::")[-1])
    if proc.returncode != 0:
        sys.stderr.write(proc.stdout + proc.stderr)
        return False, passed_tests
    return True, passed_tests


def main(argv: list[str] | None = None, pytest_runner: PytestRunnerFn | None = None) -> int:
    parser = argparse.ArgumentParser(prog="agent-lab", description="AgentCraft T3 Lab Verification CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("list", help="List registered T3 labs")

    p_verify = sub.add_parser("verify", help="Run offline deterministic tests and emit a verifiable receipt JSON")
    p_verify.add_argument("lab_id", help="Lab ID, e.g. lab-02-04")
    p_verify.add_argument("--output", "-o", help="Optional path to save receipt JSON")

    args = parser.parse_args(argv)

    if args.command == "list":
        for lab_id, meta in sorted(LAB_REGISTRY.items()):
            print(f"{lab_id}  {meta['title']}  ({meta['path']})")
        return 0

    if args.command == "verify":
        entry_meta = LAB_REGISTRY.get(args.lab_id)
        if not entry_meta:
            print(f"Error: Unknown lab '{args.lab_id}'. Run 'agent-lab list' to inspect valid IDs.", file=sys.stderr)
            return 2

        test_path = LABS_ROOT / entry_meta["path"]
        runner = pytest_runner or _default_pytest_runner
        if pytest_runner is None and not test_path.exists():
            print(f"Error: Lab test file not found at {test_path}", file=sys.stderr)
            return 2

        ok, test_names = runner(test_path)
        if not ok or not test_names:
            print(f"Verification FAILED for {args.lab_id}. No receipt emitted.", file=sys.stderr)
            return 1

        receipt = build_receipt(
            lab_id=args.lab_id,
            passed=len(test_names),
            total=len(test_names),
            test_names=test_names,
        )
        payload = json.dumps(receipt, ensure_ascii=False, indent=2)
        if args.output:
            out_path = Path(args.output)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(payload, encoding="utf-8")
        print(payload)
        return 0

    return 1


def entry() -> None:
    raise SystemExit(main())


if __name__ == "__main__":
    entry()
