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


def test_junit_xml_parser_rejects_skipped_or_failed_and_accepts_full_pass(tmp_path):
    from lab_cli.cli import _parse_junit_xml

    skipped_xml = tmp_path / "skipped.xml"
    skipped_xml.write_text(
        '<testsuites><testsuite name="pytest" tests="2" errors="0" failures="0" skipped="1">'
        '<testcase classname="mod.test_a" name="test_ok" />'
        '<testcase classname="mod.test_a" name="test_skip"><skipped message="skip" /></testcase>'
        '</testsuite></testsuites>',
        encoding="utf-8",
    )
    assert _parse_junit_xml(skipped_xml) == (False, [])

    passing_xml = tmp_path / "passing.xml"
    passing_xml.write_text(
        '<testsuites><testsuite name="pytest" tests="2" errors="0" failures="0" skipped="0">'
        '<testcase classname="mod.test_a" name="test_b" />'
        '<testcase classname="mod.test_a" name="test_a" />'
        '</testsuite></testsuites>',
        encoding="utf-8",
    )
    ok, names = _parse_junit_xml(passing_xml)
    assert ok is True
    assert names == ["mod.test_a::test_a", "mod.test_a::test_b"]
