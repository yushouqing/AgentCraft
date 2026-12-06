import json
from lab_cli.cli import LAB_REGISTRY, main


def test_list_command_prints_registered_labs(capsys):
    code = main(["list"])
    assert code == 0
    out = capsys.readouterr().out
    assert "lab-02-04" in out
    assert "lab-03-02" in out
    assert len(LAB_REGISTRY) >= 4


def test_verify_unknown_lab_returns_nonzero(capsys):
    code = main(["verify", "lab-99-99"])
    assert code != 0
    err = capsys.readouterr().err
    assert "Unknown lab" in err


def test_verify_writes_valid_receipt_when_runner_passes(tmp_path):
    out_file = tmp_path / "receipt.json"
    code = main(
        ["verify", "lab-02-04", "--output", str(out_file)],
        pytest_runner=lambda _path: (True, ["test_wiki_links", "test_pr_review"]),
    )
    assert code == 0
    data = json.loads(out_file.read_text(encoding="utf-8"))
    assert data["labId"] == "lab-02-04"
    assert data["passed"] == 2 and data["total"] == 2
    assert len(data["receiptHash"]) == 64


def test_verify_returns_nonzero_and_writes_no_receipt_on_failure(tmp_path):
    out_file = tmp_path / "receipt.json"
    code = main(
        ["verify", "lab-02-04", "--output", str(out_file)],
        pytest_runner=lambda _path: (False, []),
    )
    assert code == 1
    assert not out_file.exists()
