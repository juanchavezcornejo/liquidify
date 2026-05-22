"""Unit tests for scripts/checks/spec_lock.py."""
import hashlib
import tempfile
from pathlib import Path

import pytest

from scripts.checks.spec_lock import (
    SHORT_HASH_LEN,
    SpecLock,
    component_name,
    compute_hash,
    lock_spec,
    short,
)

_SAMPLE_SPEC = "# MyComponent\n\n## Purpose\nTest spec.\n"
_SAMPLE_SPEC_HASH = hashlib.sha256(_SAMPLE_SPEC.encode()).hexdigest()


def _make_spec_dir(content: str = _SAMPLE_SPEC) -> Path:
    d = Path(tempfile.mkdtemp(prefix="lq223_"))
    spec = d / "spec.md"
    spec.write_text(content)
    return d


def _write_lock(d: Path, digest: str) -> Path:
    lock = d / "spec.lock"
    lock.write_text(digest)
    return lock


class TestHelpers:
    def test_compute_hash_sha256_hex(self):
        d = _make_spec_dir()
        h = compute_hash(d / "spec.md")
        assert len(h) == 64
        assert h == _SAMPLE_SPEC_HASH

    def test_compute_hash_same_content_same_hash(self):
        d1 = _make_spec_dir()
        d2 = _make_spec_dir()
        assert compute_hash(d1 / "spec.md") == compute_hash(d2 / "spec.md")

    def test_compute_hash_different_content_different_hash(self):
        d1 = _make_spec_dir("hello")
        d2 = _make_spec_dir("world")
        assert compute_hash(d1 / "spec.md") != compute_hash(d2 / "spec.md")

    def test_compute_hash_trailing_newline_matters(self):
        d1 = _make_spec_dir("hello\n")
        d2 = _make_spec_dir("hello")
        assert compute_hash(d1 / "spec.md") != compute_hash(d2 / "spec.md")

    def test_short_truncates(self):
        assert short(_SAMPLE_SPEC_HASH) == _SAMPLE_SPEC_HASH[:SHORT_HASH_LEN]

    def test_short_length(self):
        assert SHORT_HASH_LEN == 7
        assert len(short(_SAMPLE_SPEC_HASH)) == 7

    def test_component_name_from_spec_path(self):
        d = _make_spec_dir()
        comp = component_name(d / "spec.md")
        assert comp == d.name


class TestCheckerBasics:
    def test_name(self):
        assert SpecLock.name == "spec_lock"

    def test_stages(self):
        assert "pre-commit" in SpecLock.stages

    def test_file_globs_matches_spec_md(self):
        assert "**/spec.md" in SpecLock.file_globs


class TestRunMatching:
    def test_matching_hashes_passes(self):
        d = _make_spec_dir()
        _write_lock(d, _SAMPLE_SPEC_HASH)
        checker = SpecLock(
            changed_files=[d / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0

    def test_mismatched_hases_fails(self):
        d = _make_spec_dir()
        _write_lock(d, "0" * 64)
        checker = SpecLock(
            changed_files=[d / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1
        f = report.findings[0]
        assert f.severity == "error"
        assert f.file == str(d / "spec.md")

    def test_mismatched_message_contains_hashes(self):
        d = _make_spec_dir()
        _write_lock(d, "deadbeef" + "0" * 56)
        checker = SpecLock(
            changed_files=[d / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        got_short = short(_SAMPLE_SPEC_HASH)
        want_short = "deadbee"
        assert got_short in report.findings[0].message
        assert want_short in report.findings[0].message

    def test_mismatched_message_contains_component_name(self):
        d = _make_spec_dir()
        _write_lock(d, "0" * 64)
        checker = SpecLock(
            changed_files=[d / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        comp = d.name
        assert comp in report.findings[0].message

    def test_no_lock_file_passes(self):
        d = _make_spec_dir()
        checker = SpecLock(
            changed_files=[d / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0

    def test_spec_file_deleted_skipped(self):
        d = _make_spec_dir()
        _write_lock(d, _SAMPLE_SPEC_HASH)
        spec_path = d / "spec.md"
        spec_path.unlink()
        checker = SpecLock(
            changed_files=[spec_path],
            stage="pre-commit",
        )
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0

    def test_multiple_specs_one_mismatch(self):
        d1 = _make_spec_dir()
        _write_lock(d1, _SAMPLE_SPEC_HASH)
        d2 = _make_spec_dir("other content")
        _write_lock(d2, "0" * 64)
        checker = SpecLock(
            changed_files=[d1 / "spec.md", d2 / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1

    def test_multiple_specs_both_mismatch(self):
        d1 = _make_spec_dir()
        _write_lock(d1, "a" * 64)
        d2 = _make_spec_dir("other")
        _write_lock(d2, "b" * 64)
        checker = SpecLock(
            changed_files=[d1 / "spec.md", d2 / "spec.md"],
            stage="pre-commit",
        )
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 2

    def test_non_spec_md_files_ignored(self):
        checker = SpecLock(
            changed_files=[Path("src/foo.tsx"), Path("src/bar.css")],
            stage="pre-commit",
        )
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0

    def test_empty_changed_files(self):
        checker = SpecLock(changed_files=[], stage="pre-commit")
        report = checker.run()
        assert report.passed


class TestLockSpec:
    def test_creates_lock_file(self):
        d = _make_spec_dir()
        spec = d / "spec.md"
        dname = d.name

        fake_root = Path(tempfile.mkdtemp(prefix="repo_"))
        comp_dir = fake_root / "packages" / "@liquidify" / "react" / "src" / "components" / dname
        comp_dir.mkdir(parents=True)
        spec.rename(comp_dir / "spec.md")

        from scripts.checks import spec_lock as sl
        original_root = sl.REPO_ROOT
        try:
            sl.REPO_ROOT = fake_root
            result = lock_spec(dname)
            assert result == 0
            lock = comp_dir / "spec.lock"
            assert lock.exists()
            assert lock.read_text().strip() == _SAMPLE_SPEC_HASH
        finally:
            sl.REPO_ROOT = original_root

    def test_lock_spec_missing_component(self):
        from scripts.checks import spec_lock as sl
        result = lock_spec("nonexistent-component-xyz")
        assert result == 1


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "spec_lock" in names

    def test_checker_has_correct_stages(self):
        assert "pre-commit" in SpecLock.stages
        assert "commit-msg" not in SpecLock.stages
        assert "pre-push" not in SpecLock.stages
