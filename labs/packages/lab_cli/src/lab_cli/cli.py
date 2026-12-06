from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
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
        "title": "Stage 3 · 事件驱动异步 Agent（三策略路由与占位符恢复）",
        "path": "stage_03_tools_mcp_async/tests/test_lab_03_04_async_events.py",
    },
    "lab-04-01": {
        "title": "Stage 4 · 极简七工具 Coding Agent 文件系统内核",
        "path": "stage_04_coding_harness/tests/test_lab_04_01_kernel.py",
    },
    "lab-04-03": {
        "title": "Stage 4 · Shell AST 语义安全解析器与默认断网出口白名单",
        "path": "stage_04_coding_harness/tests/test_lab_04_03_shell_ast.py",
    },
    "lab-04-04": {
        "title": "Stage 4 · 服务端真值校验、SQL Artifact 与 A2UI 安全声明式卡片",
        "path": "stage_04_coding_harness/tests/test_lab_04_04_meta_code.py",
    },
    "lab-05-03": {
        "title": "Stage 5 · OpenTelemetry GenAI 追踪与消融/替换双决策评测矩阵",
        "path": "stage_05_eval_evolution/tests/test_lab_05_03_otel_eval.py",
    },
    "lab-05-04": {
        "title": "Stage 5 · 不可自改可信根（TCB）与受控双循环离线进化门控",
        "path": "stage_05_eval_evolution/tests/test_lab_05_04_evolution.py",
    },
    "lab-06-01": {
        "title": "Stage 6 · OS 同构多 Agent 协作引擎（VFS 四区、独立评审与级联取消）",
        "path": "stage_06_multi_agent_frontier/tests/test_lab_06_01_os_multi_agent.py",
    },
    "lab-06-02": {
        "title": "Stage 6 · A2A 协议互操作与 .NET 9 Minimal API 企业中台桥接",
        "path": "stage_06_multi_agent_frontier/tests/test_lab_06_02_a2a_dotnet.py",
    },
    "lab-06-03": {
        "title": "Stage 6 · 快交互 + 慢军师实时流式原型与 Barge-in 打断",
        "path": "stage_06_multi_agent_frontier/tests/test_lab_06_03_fast_slow.py",
    },
    "lab-06-04": {
        "title": "Stage 6 · Agent 后训练管线（Fail-to-Pass、Loss Masking 与 RLVR 惩罚）",
        "path": "stage_06_multi_agent_frontier/tests/test_lab_06_04_post_training.py",
    },
    "lab-06-05": {
        "title": "Stage 6 · Capstone 6（ShopPilot v1.0 专家毕业 12 项契约总验收）",
        "path": "stage_06_multi_agent_frontier/tests/test_lab_06_05_capstone_v1.py",
    },
}

PytestRunnerFn = Callable[[Path], tuple[bool, list[str]]]


def _parse_junit_xml(xml_path: Path) -> tuple[bool, list[str]]:
    if not xml_path.exists():
        return False, []
    try:
        root = ET.parse(xml_path).getroot()
    except ET.ParseError:
        return False, []

    suites = [root] if root.tag == "testsuite" else list(root.findall("testsuite"))
    if not suites:
        return False, []

    total_tests = 0
    passed_names: list[str] = []
    for suite in suites:
        tests = int(suite.attrib.get("tests", "0"))
        failures = int(suite.attrib.get("failures", "0"))
        errors = int(suite.attrib.get("errors", "0"))
        skipped = int(suite.attrib.get("skipped", "0"))
        if failures > 0 or errors > 0 or skipped > 0:
            return False, []
        total_tests += tests
        for tc in suite.findall("testcase"):
            if (
                tc.find("failure") is not None
                or tc.find("error") is not None
                or tc.find("skipped") is not None
            ):
                return False, []
            classname = (tc.attrib.get("classname") or "").strip()
            name = (tc.attrib.get("name") or "").strip()
            if not name:
                return False, []
            node_id = f"{classname}::{name}" if classname else name
            passed_names.append(node_id)

    if total_tests <= 0 or len(passed_names) != total_tests or len(set(passed_names)) != total_tests:
        return False, []
    return True, sorted(passed_names)


def _default_pytest_runner(test_file: Path) -> tuple[bool, list[str]]:
    with tempfile.TemporaryDirectory() as tmp_dir:
        junit_path = Path(tmp_dir) / "report.xml"
        try:
            proc = subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "pytest",
                    "-c",
                    str(LABS_ROOT / "pyproject.toml"),
                    "-v",
                    "--tb=short",
                    f"--junitxml={junit_path}",
                    str(test_file),
                ],
                cwd=str(LABS_ROOT),
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=120,
                check=False,
            )
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"Error: pytest timed out after 120s for {test_file}\n")
            return False, []

        if proc.returncode != 0:
            sys.stderr.write(proc.stdout + proc.stderr)
            return False, []

        ok, test_names = _parse_junit_xml(junit_path)
        if not ok:
            sys.stderr.write(proc.stdout + proc.stderr)
            return False, []
        return True, test_names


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
