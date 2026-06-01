"""Unit tests for scripts/checks/spec_lock.py · LQ-223."""
from pathlib import Path

import pytest

from scripts.checks.spec_lock import (
    LOCK_NAME,
    SPEC_NAME,
    SpecLock,
    _is_component_spec,
    sha256_hex,
)


def _run(files: list[Path], tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> "object":
    monkeypatch.chdir(tmp_path)
    checker = SpecLock(changed_files=files, stage="pre-commit")
    return checker.run()


def _make_spec(tmp_path: Path, component: str, body: str, lock_digest: str | None = None) -> Path:
    spec_dir = tmp_path / "packages" / "react" / "src" / "components" / component
    spec_dir.mkdir(parents=True, exist_ok=True)
    spec = spec_dir / "spec.md"
    spec.write_text(body)
    if lock_digest is not None:
        (spec_dir / "spec.lock").write_text(lock_digest)
    return spec


class TestIsComponentSpec:
    def test_valid(self) -> None:
        assert _is_component_spec(
            Path("packages/react/src/components/Button/spec.md")
        )

    def test_outside_components(self) -> None:
        assert not _is_component_spec(
            Path("packages/react/src/spec.md")
        )

    def test_not_named_spec_md(self) -> None:
        assert not _is_component_spec(
            Path("packages/react/src/components/Button/notes.md")
        )

    def test_outside_packages(self) -> None:
        assert not _is_component_spec(
            Path("docs/components/Button/spec.md")
        )

    def test_scoped_package_layout(self) -> None:
        """Real workspace uses `packages/@liquidify/react/...` — the scope
        segment shifts `src` from index 2 to index 3."""
        assert _is_component_spec(
            Path("packages/@liquidify/react/src/components/button/spec.md")
        )

    def test_deeply_nested_scope_still_matches(self) -> None:
        assert _is_component_spec(
            Path("packages/@a/b/c/src/components/x/spec.md")
        )

    def test_rejects_package_literally_named_src(self) -> None:
        """`src_idx >= 2` guard prevents a degenerate `packages/src/...`
        layout from being interpreted as a component spec."""
        assert not _is_component_spec(
            Path("packages/src/components/Button/spec.md")
        )


class TestRun:
    def test_missing_lock_is_draft(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        spec = _make_spec(tmp_path, "Button", "# Spec\n")
        r = _run([spec.relative_to(tmp_path)], tmp_path, monkeypatch)
        assert r.passed

    def test_matching_lock_passes(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        body = "# Spec\nbody\n"
        spec = _make_spec(tmp_path, "Button", body)
        digest = sha256_hex(spec)
        (spec.parent / "spec.lock").write_text(digest)

        r = _run([spec.relative_to(tmp_path)], tmp_path, monkeypatch)
        assert r.passed

    def test_mismatch_blocks(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        spec = _make_spec(tmp_path, "Button", "# Updated spec\n", lock_digest="deadbeef" * 8)
        r = _run([spec.relative_to(tmp_path)], tmp_path, monkeypatch)
        assert not r.passed
        msg = r.findings[0].message
        assert "hash mismatch" in msg
        assert "Button" in msg
        assert "spec:lock Button" in msg

    def test_lock_with_trailing_whitespace_handled(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        body = "# Spec\n"
        spec = _make_spec(tmp_path, "Card", body)
        digest = sha256_hex(spec)
        (spec.parent / "spec.lock").write_text(digest + "\n   \n")

        r = _run([spec.relative_to(tmp_path)], tmp_path, monkeypatch)
        assert r.passed

    def test_non_spec_paths_ignored(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        r = _run([Path("packages/react/src/index.ts")], tmp_path, monkeypatch)
        assert r.passed


class TestSha256Hex:
    def test_known(self, tmp_path: Path) -> None:
        p = tmp_path / "x.md"
        p.write_text("hello")
        # Known SHA-256 of "hello"
        assert sha256_hex(p) == (
            "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
        )


class TestMetadata:
    def test_constants(self) -> None:
        assert SPEC_NAME == "spec.md"
        assert LOCK_NAME == "spec.lock"

    def test_stage(self) -> None:
        assert SpecLock.stages == ["pre-commit"]

    def test_name(self) -> None:
        assert SpecLock.name == "spec_lock"
