"""Unit tests for scripts/checks/adr_refs_exist.py."""

from pathlib import Path

import scripts.checks.adr_refs_exist as mod
from scripts.checks.adr_refs_exist import AdrRefsExist


def _seed_adrs(tmp_path: Path, numbers: list[str]) -> Path:
    adr_dir = tmp_path / "docs" / "adr"
    adr_dir.mkdir(parents=True, exist_ok=True)
    for n in numbers:
        (adr_dir / f"{n}-stub.md").write_text(f"# ADR-{n}\n")
    return adr_dir


def _run(tmp_path: Path, content: str, known: list[str]) -> list:
    mod.ADR_DIR = _seed_adrs(tmp_path, known)
    src = tmp_path / "docs" / "probe.md"
    src.write_text(content)
    return AdrRefsExist(changed_files=[], stage="pre-commit").run([src])


def test_resolved_reference_passes(tmp_path):
    assert _run(tmp_path, "See ADR-0001 and ADR-0002.", ["0001", "0002"]) == []


def test_dangling_reference_is_flagged(tmp_path):
    reports = _run(tmp_path, "Superseded by ADR-0010.", ["0001", "0002"])
    assert len(reports) == 1
    assert "ADR-0010" in reports[0].message


def test_multiple_dangling_references_each_reported(tmp_path):
    reports = _run(tmp_path, "ADR-0010 and ADR-0099 are gone.", ["0001"])
    assert {r.line for r in reports} == {1}
    assert len(reports) == 2


def test_line_number_is_accurate(tmp_path):
    reports = _run(tmp_path, "first\nsecond ADR-0042 here\nthird", ["0001"])
    assert len(reports) == 1
    assert reports[0].line == 2


def test_pending_open_decision_reference_is_exempt(tmp_path):
    # §19-style open-decisions ledger: an id cited as pending has no file yet.
    content = "| ADR-0009 | mount strategy | pending | … |"
    assert _run(tmp_path, content, ["0001"]) == []


def test_pending_marker_does_not_mask_other_lines(tmp_path):
    content = "| ADR-0009 | x | pending |\nResolved: see ADR-0042."
    reports = _run(tmp_path, content, ["0001"])
    assert len(reports) == 1
    assert reports[0].line == 2
