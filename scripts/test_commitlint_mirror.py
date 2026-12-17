"""Unit tests for scripts/checks/commitlint_mirror.py · LQ-70B B14."""

from pathlib import Path

from scripts.checks.commitlint_mirror import CONFIG, CommitlintMirror
from scripts.checks.conventional_commit import (
    ALLOWED_TYPES,
    MAX_HEADER_LENGTH,
    MAX_SUBJECT_LENGTH,
    NEEDS_LQ,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


def _write_config(tmp_path, *, types=None, max_len=None, header_len=MAX_HEADER_LENGTH, needs=None):
    types = list(types if types is not None else sorted(ALLOWED_TYPES))
    max_len = MAX_SUBJECT_LENGTH if max_len is None else max_len
    needs = list(needs if needs is not None else sorted(NEEDS_LQ))
    types_arr = ", ".join(f'"{t}"' for t in types)
    needs_arr = ", ".join(f'"{t}"' for t in needs)
    (tmp_path / CONFIG).write_text(
        f"const ALLOWED_TYPES = [{types_arr}]\n"
        f"const NEEDS_LQ = new Set([{needs_arr}])\n"
        "export default {\n"
        '  rules: {\n'
        f'    "type-enum": [2, "always", ALLOWED_TYPES],\n'
        f'    "header-max-length": [2, "always", {header_len}],\n'
        f'    "summary-max-length": [2, "always", {max_len}],\n'
        "  },\n"
        "}\n"
    )


class TestRun:
    def test_in_sync_passes(self, monkeypatch, tmp_path):
        _write_config(tmp_path)
        monkeypatch.chdir(tmp_path)
        assert CommitlintMirror().run([]) == []

    def test_type_drift_flagged(self, monkeypatch, tmp_path):
        _write_config(tmp_path, types=[*sorted(ALLOWED_TYPES), "wip"])
        monkeypatch.chdir(tmp_path)
        reports = CommitlintMirror().run([])
        assert len(reports) == 1
        assert "allowed-type set" in reports[0].message
        assert reports[0].severity == "error"

    def test_max_length_drift_flagged(self, monkeypatch, tmp_path):
        _write_config(tmp_path, max_len=100)
        monkeypatch.chdir(tmp_path)
        reports = CommitlintMirror().run([])
        assert len(reports) == 1
        assert "summary-length ceiling" in reports[0].message

    def test_header_length_drift_flagged(self, monkeypatch, tmp_path):
        _write_config(tmp_path, header_len=120)
        monkeypatch.chdir(tmp_path)
        reports = CommitlintMirror().run([])
        assert len(reports) == 1
        assert "header-length ceiling" in reports[0].message

    def test_needs_lq_drift_flagged(self, monkeypatch, tmp_path):
        _write_config(tmp_path, needs=["feat", "fix"])  # dropped refactor
        monkeypatch.chdir(tmp_path)
        reports = CommitlintMirror().run([])
        assert len(reports) == 1
        assert "LQ-backlink type set" in reports[0].message

    def test_absent_config_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert CommitlintMirror().run([]) == []


class TestRealTree:
    def test_real_config_in_sync(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert CommitlintMirror().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert CommitlintMirror.name == "commitlint_mirror"
        assert CommitlintMirror.stage == "pre-commit"
        assert CommitlintMirror.default_severity == "error"
