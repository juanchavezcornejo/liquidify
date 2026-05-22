"""Unit tests for scripts/checks/generated_dirs.py."""
from pathlib import Path

from scripts.checks.generated_dirs import (
    GENERATED_DIRS,
    GeneratedDirs,
    _matches,
)
from scripts.lib.report import CheckReport


def _run_checker(paths: list[str]) -> CheckReport:
    checker = GeneratedDirs(
        changed_files=[Path(p) for p in paths],
        stage="pre-commit",
    )
    return checker.run()


class TestPatterns:
    def test_dist_match(self):
        assert _matches("packages/*/dist/**", "packages/foo/dist/bar.js")

    def test_dist_nested_match(self):
        assert _matches("packages/*/dist/**", "packages/my-pkg/dist/nested/deep/file.css")

    def test_dist_rejects_root(self):
        assert not _matches("packages/*/dist/**", "packages/dist/foo.js")

    def test_dist_rejects_non_packages(self):
        assert not _matches("packages/*/dist/**", "src/not-packages.ts")

    def test_dist_rejects_src(self):
        assert not _matches("packages/*/dist/**", "packages/my-pkg/src/main.ts")

    def test_build_match(self):
        assert _matches("packages/tokens/build/**", "packages/tokens/build/styles.css")

    def test_build_rejects_other_package(self):
        assert not _matches("packages/tokens/build/**", "packages/other/build/not.ts")

    def test_css_match(self):
        assert _matches("packages/tokens/css/**", "packages/tokens/css/variables.css")

    def test_coverage_match(self):
        assert _matches("packages/*/coverage/**", "packages/react/coverage/lcov.info")

    def test_coverage_rejects_root(self):
        assert not _matches("packages/*/coverage/**", "packages/coverage/root.json")

    def test_turbo_match(self):
        assert _matches(".turbo/**", ".turbo/cache/something")

    def test_coverage_root_match(self):
        assert _matches("coverage/**", "coverage/lcov.info")

    def test_playwright_report_match(self):
        assert _matches("playwright-report/**", "playwright-report/index.html")

    def test_test_results_match(self):
        assert _matches("test-results/**", "test-results/output.json")

    def test_node_modules_match(self):
        assert _matches("node_modules/**", "node_modules/react/index.js")


class TestCheckerRun:
    def test_clean_files_pass(self):
        r = _run_checker([
            "packages/react/src/Button.tsx",
            "scripts/check.py",
            "docs/adr/0001.md",
        ])
        assert r.passed
        assert len(r.findings) == 0

    def test_single_dist_file_rejected(self):
        r = _run_checker(["packages/react/dist/foo.js"])
        assert not r.passed
        assert len(r.findings) == 1
        f = r.findings[0]
        assert f.file == "packages/react/dist/foo.js"
        assert "generated artifact" in f.message
        assert "pnpm -w build" in f.message

    def test_single_coverage_file_rejected(self):
        r = _run_checker(["packages/react/coverage/lcov.info"])
        assert not r.passed
        assert len(r.findings) == 1
        f = r.findings[0]
        assert "generated artifact" in f.message
        assert "pnpm -w test --coverage" in f.message

    def test_turbo_file_rejected(self):
        r = _run_checker([".turbo/cache/thing"])
        assert not r.passed
        assert len(r.findings) == 1

    def test_node_modules_rejected(self):
        r = _run_checker(["node_modules/react/index.js"])
        assert not r.passed
        assert len(r.findings) == 1
        f = r.findings[0]
        assert "pnpm install" in f.message

    def test_mixed_files_reports_only_generated(self):
        r = _run_checker([
            "packages/react/src/Button.tsx",
            "packages/react/dist/bar.css",
            "scripts/check.py",
            "coverage/lcov.info",
        ])
        assert not r.passed
        assert len(r.findings) == 2
        files = {f.file for f in r.findings}
        assert "packages/react/dist/bar.css" in files
        assert "coverage/lcov.info" in files

    def test_message_does_not_duplicate_path(self):
        r = _run_checker(["packages/react/dist/foo.js"])
        f = r.findings[0]
        assert f.file not in f.message

    def test_empty_changed_files_passes(self):
        r = _run_checker([])
        assert r.passed
        assert len(r.findings) == 0


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "generated_dirs" in names

    def test_checker_has_correct_stages(self):
        assert "pre-commit" in GeneratedDirs.stages
        assert "commit-msg" not in GeneratedDirs.stages
        assert "pre-push" not in GeneratedDirs.stages


class TestGeneratedDirsList:
    def test_all_entries_are_tuples(self):
        for entry in GENERATED_DIRS:
            assert isinstance(entry, tuple)
            assert len(entry) == 2

    def test_all_patterns_end_with_globstar(self):
        for pattern, _ in GENERATED_DIRS:
            assert pattern.endswith("/**") or pattern.endswith("*")

    def test_expected_patterns_present(self):
        patterns = {p for p, _ in GENERATED_DIRS}
        assert "packages/*/dist/**" in patterns
        assert "packages/tokens/build/**" in patterns
        assert "packages/tokens/css/**" in patterns
        assert "packages/*/coverage/**" in patterns
        assert ".turbo/**" in patterns
        assert "coverage/**" in patterns
        assert "playwright-report/**" in patterns
        assert "test-results/**" in patterns
        assert "node_modules/**" in patterns
