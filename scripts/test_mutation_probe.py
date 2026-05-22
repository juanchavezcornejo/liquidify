"""Unit tests for scripts/checks/mutation_probe.py · LQ-210 (ADR-0002)."""
from pathlib import Path

import pytest

from scripts.checks.mutation_probe import (
    TRAILER_RE,
    MutationProbe,
    _has_trailer,
    _is_test_file,
)


def _run(files: list[Path], message: str | None, tmp_path: Path,
         monkeypatch: pytest.MonkeyPatch) -> "object":
    monkeypatch.chdir(tmp_path)
    git_dir = tmp_path / ".git"
    git_dir.mkdir(parents=True, exist_ok=True)
    if message is not None:
        (git_dir / "COMMIT_EDITMSG").write_text(message)
    checker = MutationProbe(changed_files=files, stage="commit-msg")
    return checker.run()


class TestIsTestFile:
    def test_packages_test_tsx(self) -> None:
        assert _is_test_file(Path("packages/react/src/Button.test.tsx"))

    def test_packages_test_ts(self) -> None:
        assert _is_test_file(Path("packages/glass/src/lib.test.ts"))

    def test_packages_e2e_spec(self) -> None:
        assert _is_test_file(Path("packages/react/src/Button.e2e.spec.ts"))

    def test_apps_test_file(self) -> None:
        assert _is_test_file(Path("apps/playground/src/x.test.ts"))

    def test_non_test_file(self) -> None:
        assert not _is_test_file(Path("packages/react/src/Button.tsx"))

    def test_outside_scope(self) -> None:
        assert not _is_test_file(Path("scripts/test_check.py"))
        assert not _is_test_file(Path("docs/foo.test.ts"))


class TestTrailerRegex:
    def test_valid_trailer(self) -> None:
        assert TRAILER_RE.match("Mutation-Probe: change x() to noop")

    def test_diff_form(self) -> None:
        assert TRAILER_RE.match("Mutation-Probe: - return true / + return false")

    def test_missing_space(self) -> None:
        assert not TRAILER_RE.match("Mutation-Probe:x")

    def test_too_long(self) -> None:
        assert not TRAILER_RE.match("Mutation-Probe: " + "x" * 201)

    def test_other_trailer_rejected(self) -> None:
        assert not TRAILER_RE.match("Co-Authored-By: someone")


class TestHasTrailer:
    def test_finds_in_body(self) -> None:
        msg = "feat: x · LQ-210\n\nbody\n\nMutation-Probe: flip condition"
        assert _has_trailer(msg)

    def test_missing(self) -> None:
        msg = "feat: x · LQ-210\n\nbody"
        assert not _has_trailer(msg)


class TestRun:
    def test_no_test_files_passes(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run([Path("packages/react/src/x.tsx")],
                  "feat: x · LQ-1", tmp_path, monkeypatch)
        assert r.passed

    def test_test_file_with_trailer_passes(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        msg = "feat(react): add Button test · LQ-210\n\nMutation-Probe: change x() to noop"
        r = _run([Path("packages/react/src/Button.test.tsx")],
                  msg, tmp_path, monkeypatch)
        assert r.passed

    def test_test_file_without_trailer_fails(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        msg = "feat(react): add Button test · LQ-210\n\nno trailer here"
        r = _run([Path("packages/react/src/Button.test.tsx")],
                  msg, tmp_path, monkeypatch)
        assert not r.passed
        assert "Mutation-Probe" in r.findings[0].message

    def test_empty_message_fails_when_test_staged(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run([Path("packages/react/src/Button.test.tsx")],
                  "", tmp_path, monkeypatch)
        assert not r.passed

    def test_error_names_test_file(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run([Path("packages/react/src/Button.test.tsx")],
                  "x", tmp_path, monkeypatch)
        assert "packages/react/src/Button.test.tsx" in r.findings[0].message


class TestMetadata:
    def test_name(self) -> None:
        assert MutationProbe.name == "mutation_probe"

    def test_stage(self) -> None:
        assert MutationProbe.stages == ["commit-msg"]
