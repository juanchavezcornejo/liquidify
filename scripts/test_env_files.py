from pathlib import Path

from scripts.checks.env_files import EnvFiles
from scripts.lib.report import CheckReport


def _run_checker(files: list[str]) -> CheckReport:
    checker = EnvFiles(
        changed_files=[Path(f) for f in files],
        stage="pre-commit",
    )
    return checker.run()


class TestValidCases:
    def test_no_changed_files(self):
        r = _run_checker([])
        assert r.passed
        assert len(r.findings) == 0

    def test_non_env_files_ignored(self):
        r = _run_checker(["src/index.ts", "README.md", "package.json"])
        assert r.passed
        assert len(r.findings) == 0

    def test_env_example_allowed(self):
        r = _run_checker([".env.example"])
        assert r.passed
        assert len(r.findings) == 0

    def test_env_prod_example_allowed(self):
        r = _run_checker([".env.production.example"])
        assert r.passed
        assert len(r.findings) == 0

    def test_env_local_example_allowed(self):
        r = _run_checker([".env.local.example"])
        assert r.passed
        assert len(r.findings) == 0

    def test_multiple_examples_all_passed(self):
        r = _run_checker([".env.example", ".env.prod.example"])
        assert r.passed
        assert len(r.findings) == 0


class TestInvalidCases:
    def test_dotenv_blocked(self):
        r = _run_checker([".env"])
        assert not r.passed
        assert len(r.findings) == 1
        assert ".env" in r.findings[0].message
        assert r.findings[0].severity == "error"

    def test_env_prod_blocked(self):
        r = _run_checker([".env.prod"])
        assert not r.passed
        assert len(r.findings) == 1

    def test_env_local_blocked(self):
        r = _run_checker([".env.local"])
        assert not r.passed
        assert len(r.findings) == 1

    def test_env_production_blocked(self):
        r = _run_checker([".env.production"])
        assert not r.passed
        assert len(r.findings) == 1

    def test_env_staging_blocked(self):
        r = _run_checker([".env.staging"])
        assert not r.passed

    def test_multiple_blocked_reports_each(self):
        r = _run_checker([".env", ".env.prod", ".env.local"])
        assert not r.passed
        assert len(r.findings) == 3

    def test_message_includes_example_guidance(self):
        r = _run_checker([".env"])
        assert ".example" in r.findings[0].message

    def test_message_includes_file_name(self):
        r = _run_checker([".env.prod"])
        assert ".env.prod" in r.findings[0].message

    def test_message_includes_gitignore_guidance(self):
        r = _run_checker([".env"])
        assert ".gitignore" in r.findings[0].message

    def test_file_path_in_finding(self):
        r = _run_checker([".env"])
        assert r.findings[0].file == ".env"

    def test_nested_env_blocked(self):
        r = _run_checker(["config/.env"])
        assert not r.passed
        assert r.findings[0].file == "config/.env"
        assert ".env" in r.findings[0].message

    def test_mixed_allowed_and_blocked(self):
        r = _run_checker([".env.example", ".env", ".env.prod.example", ".env.local"])
        assert not r.passed
        assert len(r.findings) == 2


class TestEdgeCases:
    def test_file_named_envxml_not_matched(self):
        r = _run_checker(["env.xml"])
        assert r.passed

    def test_file_named_envts_not_matched(self):
        r = _run_checker(["env.ts"])
        assert r.passed

    def test_file_ending_with_env_not_matched(self):
        r = _run_checker(["config/env"])
        assert r.passed

    def test_dotenvrc_is_blocked(self):
        r = _run_checker([".envrc"])
        assert not r.passed

    def test_file_ending_example_but_not_env(self):
        r = _run_checker(["config.example.yml"])
        assert r.passed


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "env_files" in names

    def test_checker_has_correct_stages(self):
        assert "pre-commit" in EnvFiles.stages
        assert "commit-msg" not in EnvFiles.stages
        assert "pre-push" not in EnvFiles.stages

    def test_checker_severity_is_error(self):
        assert EnvFiles.severity == "error"

    def test_checker_is_checker_subclass(self):
        from scripts.checks._base import Checker
        assert issubclass(EnvFiles, Checker)
