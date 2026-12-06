import pytest
from stage_04_coding_harness.seven_tool_kernel import SevenToolKernel


def test_read_file_supports_line_numbers_and_explicit_head_tail_truncation(tmp_path):
    kernel = SevenToolKernel(tmp_path, max_read_lines=4)
    lines = [f"line-{i}" for i in range(1, 21)]
    kernel.write_file("logs/app.log", "\n".join(lines))

    res = kernel.read_file("logs/app.log")
    assert res["ok"] is True
    assert res["truncated"] is True
    assert "1 | line-1" in res["content"]
    assert "TRUNCATED 16 lines" in res["content"]
    assert "20 | line-20" in res["content"]


def test_edit_file_enforces_unique_match_and_workspace_confinement(tmp_path):
    kernel = SevenToolKernel(tmp_path)
    kernel.write_file("src/refund.py", "TAX = 0.1\nRATE = 0.1\n")

    ambiguous = kernel.edit_file("src/refund.py", "0.1", "0.2")
    assert ambiguous["ok"] is False and ambiguous["error"] == "AMBIGUOUS_MATCH"

    ok = kernel.edit_file("src/refund.py", "TAX = 0.1", "TAX = 0.13")
    assert ok["ok"] is True and ok["replaced"] == 1

    with pytest.raises(PermissionError):
        kernel.read_file("../outside.txt")


def test_write_file_auto_syntax_lint_and_glob_grep(tmp_path):
    kernel = SevenToolKernel(tmp_path)
    bad = kernel.write_file("src/broken.py", "def bad(:\n    pass\n")
    assert bad["lint_ok"] is False and "SyntaxError" in bad["lint_message"]

    good = kernel.write_file("src/good.py", "def calc_refund(x: int) -> int:\n    return x\n")
    assert good["lint_ok"] is True

    files = kernel.glob_files("src/*.py")
    assert files == ["src/broken.py", "src/good.py"]

    hits = kernel.grep_files(r"calc_refund", "src/*.py")
    assert len(hits) == 1 and hits[0]["path"] == "src/good.py" and hits[0]["line"] == 1
