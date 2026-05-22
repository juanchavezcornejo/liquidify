"""Unit tests for scripts/checks/no_default_export.py."""
import tempfile
from pathlib import Path

from scripts.checks.no_default_export import NoDefaultExport
from scripts.checks._base import REGISTRY
from scripts.lib.report import Report


def _run_checker(files: dict[str, str]) -> list:
    paths: list[Path] = []
    temp_dir = tempfile.mkdtemp()
    tmp = Path(temp_dir)

    pkg_src = tmp / "packages" / "core" / "src"
    pkg_src.mkdir(parents=True)

    for rel_path, content in files.items():
        file_path = pkg_src / rel_path
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_text(content)
        paths.append(file_path)

    checker = NoDefaultExport()
    return checker.run(paths)


class TestNamedExportsPass:
    def test_named_const_export_passes(self):
        r = _run_checker({"lib.ts": "export const x = 1;"})
        assert len(r) == 0

    def test_named_function_export_passes(self):
        r = _run_checker({"lib.ts": "export function foo() {}"})
        assert len(r) == 0

    def test_named_class_export_passes(self):
        r = _run_checker({"lib.ts": "export class Bar {}"})
        assert len(r) == 0

    def test_named_type_export_passes(self):
        r = _run_checker({"lib.ts": "export type Foo = string;"})
        assert len(r) == 0

    def test_named_interface_export_passes(self):
        r = _run_checker({"lib.ts": "export interface I {}"})
        assert len(r) == 0

    def test_named_export_in_tsx_passes(self):
        r = _run_checker({"comp.tsx": "export const Comp = () => <div />;"})
        assert len(r) == 0

    def test_no_exports_passes(self):
        r = _run_checker({"lib.ts": "const x = 1;\nfunction f() {}"})
        assert len(r) == 0

    def test_multiple_named_exports_pass(self):
        r = _run_checker({"lib.ts": "export const a = 1;\nexport function b() {}\nexport class C {}"})
        assert len(r) == 0

    def test_type_and_value_exports_pass(self):
        r = _run_checker({"lib.ts": "export const x = 1;\nexport type T = number;"})
        assert len(r) == 0


class TestDefaultExportsFlagged:
    def test_default_function_export_flagged(self):
        r = _run_checker({"lib.ts": "export default function foo() {}"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_default_class_export_flagged(self):
        r = _run_checker({"lib.ts": "export default class Foo {}"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_default_expression_export_flagged(self):
        r = _run_checker({"lib.ts": "export default 42;"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_default_identifier_export_flagged(self):
        r = _run_checker({"lib.ts": "const x = 1;\nexport default x;"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_default_anonymous_function_flagged(self):
        r = _run_checker({"lib.ts": "export default function() {}"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_default_tsx_export_flagged(self):
        r = _run_checker({"comp.tsx": "const C = () => <div />;\nexport default C;"})
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_report_includes_file_and_line(self):
        r = _run_checker({"lib.ts": "export default 42;"})
        assert len(r) > 0
        finding = r[0]
        assert finding.file is not None
        assert finding.line is not None and finding.line > 0

    def test_multiple_default_exports_all_flagged(self):
        content = """export default function a() {}
export default class B {}
export default 42;
"""
        r = _run_checker({"lib.ts": content})
        assert len(r) > 0
        assert len(r) >= 3


class TestMixedExports:
    def test_mixed_exports_flags_default_only(self):
        content = """export const x = 1;
export default function foo() {}
export class Bar {}
"""
        r = _run_checker({"lib.ts": content})
        assert len(r) > 0
        assert len(r) == 1
        assert "default" in r[0].message.lower()


class TestFileFiltering:
    def test_non_ts_file_skipped(self):
        r = _run_checker({"lib.js": "export default 42;"})
        assert len(r) == 0

    def test_non_src_path_skipped(self):
        paths: list[Path] = []
        temp_dir = tempfile.mkdtemp()
        tmp = Path(temp_dir)
        file_path = tmp / "packages" / "core" / "test" / "util.ts"
        file_path.parent.mkdir(parents=True)
        file_path.write_text("export default 42;")
        paths.append(file_path)

        checker = NoDefaultExport()
        r = checker.run(paths)
        assert len(r) == 0

    def test_scoped_package_src_matched(self):
        paths: list[Path] = []
        temp_dir = tempfile.mkdtemp()
        tmp = Path(temp_dir)
        file_path = tmp / "packages" / "@liquidify" / "react" / "src" / "index.ts"
        file_path.parent.mkdir(parents=True)
        file_path.write_text("export default function hello() {}")
        paths.append(file_path)

        checker = NoDefaultExport()
        r = checker.run(paths)
        assert len(r) > 0
        assert any("default" in f.message.lower() for f in r)

    def test_scoped_package_non_src_skipped(self):
        paths: list[Path] = []
        temp_dir = tempfile.mkdtemp()
        tmp = Path(temp_dir)
        file_path = tmp / "packages" / "@liquidify" / "react" / "test" / "util.ts"
        file_path.parent.mkdir(parents=True)
        file_path.write_text("export default 42;")
        paths.append(file_path)

        checker = NoDefaultExport()
        r = checker.run(paths)
        assert len(r) == 0


class TestEmptyAndEdgeCases:
    def test_empty_file_passes(self):
        r = _run_checker({"lib.ts": ""})
        assert len(r) == 0

    def test_no_files_passes(self):
        checker = NoDefaultExport()
        r = checker.run([])
        assert len(r) == 0

    def test_comment_only_file_passes(self):
        r = _run_checker({"lib.ts": "// no exports here\n"})
        assert len(r) == 0

    def test_tsx_file_no_default_passes(self):
        r = _run_checker({"comp.tsx": "export const x = <div />;"})
        assert len(r) == 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        discover_checkers()
        assert "no_default_export" in REGISTRY

    def test_checker_has_correct_stages(self):
        assert NoDefaultExport.stage == "pre-commit"
