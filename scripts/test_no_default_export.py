"""Unit tests for scripts/checks/no_default_export.py · LQ-213."""
from pathlib import Path

import pytest

from scripts.checks.no_default_export import NoDefaultExport


def _write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)


def _run(files: list[Path]) -> "object":
    checker = NoDefaultExport(changed_files=files, stage="pre-commit")
    return checker.run()


class TestRejected:
    def test_default_literal(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "react" / "src" / "foo.ts"
        _write(p, "export default 1;\n")
        r = _run([Path("packages/react/src/foo.ts")])
        assert not r.passed
        assert r.findings[0].line == 1
        assert "Default exports are forbidden" in r.findings[0].message

    def test_default_function(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "react" / "src" / "comp.tsx"
        _write(p, "export default function Foo() {\n  return null;\n}\n")
        r = _run([Path("packages/react/src/comp.tsx")])
        assert not r.passed

    def test_default_class(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "glass" / "src" / "k.ts"
        _write(p, "export default class K {}\n")
        r = _run([Path("packages/glass/src/k.ts")])
        assert not r.passed

    def test_multiple_files_each_reported(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        a = tmp_path / "packages" / "react" / "src" / "a.ts"
        b = tmp_path / "packages" / "react" / "src" / "b.ts"
        _write(a, "export default 1;\n")
        _write(b, "export default 2;\n")
        r = _run([Path("packages/react/src/a.ts"), Path("packages/react/src/b.ts")])
        assert not r.passed
        assert len(r.findings) == 2

    def test_line_number_reported(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "react" / "src" / "deep.ts"
        _write(p, "// header\n// second\n\nexport default 42;\n")
        r = _run([Path("packages/react/src/deep.ts")])
        assert r.findings[0].line == 4


class TestAllowed:
    def test_named_export(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "react" / "src" / "n.ts"
        _write(p, "export const x = 1;\nexport function foo() {}\n")
        r = _run([Path("packages/react/src/n.ts")])
        assert r.passed

    def test_re_export(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "packages" / "react" / "src" / "re.ts"
        _write(p, "export * from './foo';\nexport { x } from './bar';\n")
        r = _run([Path("packages/react/src/re.ts")])
        assert r.passed

    def test_outside_scope_ignored(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.chdir(tmp_path)
        p = tmp_path / "apps" / "playground" / "src" / "x.ts"
        _write(p, "export default 1;\n")
        r = _run([Path("apps/playground/src/x.ts")])
        assert r.passed

    def test_non_ts_ignored(self, tmp_path: Path) -> None:
        r = _run([Path("packages/react/src/README.md")])
        assert r.passed

    def test_no_files_passes(self) -> None:
        r = _run([])
        assert r.passed


class TestMetadata:
    def test_name(self) -> None:
        assert NoDefaultExport.name == "no_default_export"

    def test_stage(self) -> None:
        assert NoDefaultExport.stages == ["pre-commit"]
