"""Unit tests for scripts/checks/bible_refs_exist.py."""

from pathlib import Path

import scripts.checks.bible_refs_exist as mod
from scripts.checks.bible_refs_exist import BibleRefsExist


def _seed_sections(tmp_path: Path, numbers: list[str]) -> Path:
    docs = tmp_path / "docs"
    docs.mkdir(parents=True, exist_ok=True)
    for n in numbers:
        (docs / f"s{n}-stub.md").write_text(f"# §{n}\n")
    return docs


def _run(tmp_path: Path, content: str, known: list[str]) -> list:
    mod.DOCS_DIR = _seed_sections(tmp_path, known)
    src = mod.DOCS_DIR / "probe.md"
    src.write_text(content)
    return BibleRefsExist(changed_files=[], stage="pre-commit").run([src])


def test_resolved_section_reference_passes(tmp_path):
    assert _run(tmp_path, "See §04 and §11.", ["04", "11"]) == []


def test_dangling_section_reference_is_flagged(tmp_path):
    reports = _run(tmp_path, "Platform variants in §05.", ["04", "11"])
    assert len(reports) == 1
    assert "§05" in reports[0].message


def test_line_number_is_accurate(tmp_path):
    reports = _run(tmp_path, "a\nb\nsee §24 now", ["04"])
    assert len(reports) == 1
    assert reports[0].line == 3
