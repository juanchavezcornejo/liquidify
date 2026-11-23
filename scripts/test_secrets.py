"""Unit tests for scripts/checks/secrets.py."""

import json
import shutil
import subprocess
from unittest.mock import patch, MagicMock

from scripts.checks.secrets import Secrets
from scripts.lib.report import CheckReport


def _make_gitleaks_finding(rule_id="test-rule", file_path=".env", line_content="SECRET=abc123"):
    return {
        "line": line_content,
        "offender": "REDACTED",
        "commit": "abc123def456",
        "repo": "test-repo",
        "ruleID": rule_id,
        "commitMessage": "test commit",
        "author": "test",
        "email": "test@test.com",
        "file": file_path,
        "date": "2026-01-01T00:00:00Z",
        "tags": [],
        "operation": "",
        "fingerprint": "abc123",
    }


def _mock_subprocess_run(returncode=0, stdout="", stderr=""):
    result = MagicMock(spec=subprocess.CompletedProcess)
    result.returncode = returncode
    result.stdout = stdout
    result.stderr = stderr
    return result


def _make_empty_output():
    return _mock_subprocess_run(returncode=0, stdout="", stderr="")


def _make_findings_output(findings):
    return _mock_subprocess_run(returncode=1, stdout=json.dumps(findings), stderr="")


def _make_error_output(stderr="gitleaks: command not found"):
    return _mock_subprocess_run(returncode=2, stdout="", stderr=stderr)


class TestCheckerConstants:
    def test_checker_name(self):
        assert Secrets.name == "secrets"

    def test_checker_stages(self):
        assert "pre-commit" in Secrets.stages
        assert "commit-msg" not in Secrets.stages
        assert "pre-push" not in Secrets.stages

    def test_checker_severity(self):
        assert Secrets.severity == "error"


class TestGitleaksConfigPath:
    def test_config_path_exists_relative_to_scripts(self):
        checker = Secrets(stage="pre-commit")
        config_path = checker._config_path()
        assert config_path.name == ".gitleaks.toml"
        assert "scripts" in str(config_path)


class TestCleanScan:
    def test_clean_scan_returns_passed(self, monkeypatch):
        def fake_run(*args, **kwargs):
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 0

    def test_clean_scan_exit_code_zero(self, monkeypatch):
        def fake_run(*args, **kwargs):
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.exit_code() == 0


class TestFindings:
    def test_current_gitleaks_fields_report_location_without_secret_content(self, monkeypatch):
        findings = [{
            "RuleID": "generic-api-key",
            "File": "example.env",
            "StartLine": 17,
            "Match": "secret-value-must-not-appear",
            "Secret": "secret-value-must-not-appear",
        }]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        report = Secrets(stage="pre-commit").run()
        finding = report.findings[0]
        assert not report.passed
        assert finding.file == "example.env"
        assert finding.line == 17
        assert "generic-api-key" in finding.message
        assert "secret-value-must-not-appear" not in finding.message

    def test_single_finding(self, monkeypatch):
        findings = [_make_gitleaks_finding(rule_id="notion-api-key", file_path="scripts/.env", line_content="NOTION_API_KEY=ntn_abc")]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 1
        f = report.findings[0]
        assert f.file == "scripts/.env"
        assert f.severity == "error"

    def test_multiple_findings(self, monkeypatch):
        findings = [
            _make_gitleaks_finding(rule_id="notion-api-key", file_path="scripts/.env", line_content="NOTION_API_KEY=ntn_abc"),
            _make_gitleaks_finding(rule_id="figma-token", file_path="scripts/.env", line_content="FIGMA_TOKEN=figd_abc"),
        ]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert not report.passed
        assert len(report.findings) == 2

    def test_finding_includes_rule_id(self, monkeypatch):
        findings = [_make_gitleaks_finding(rule_id="notion-api-key", file_path="test.txt")]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert "notion-api-key" in report.findings[0].message

    def test_finding_includes_file(self, monkeypatch):
        findings = [_make_gitleaks_finding(rule_id="notion-api-key", file_path="scripts/secrets.env")]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.findings[0].file == "scripts/secrets.env"

    def test_finding_no_line_number_from_gitleaks(self, monkeypatch):
        findings = [_make_gitleaks_finding(rule_id="notion-api-key", file_path="test.txt")]
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_findings_output(findings))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert isinstance(report.findings[0].line, int)


class TestGitleaksCommand:
    def test_command_includes_staged_flag(self, monkeypatch):
        captured_cmd = []

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_parts = " ".join(captured_cmd[0])
        assert "--staged" in cmd_parts

    def test_command_includes_no_banner(self, monkeypatch):
        captured_cmd = []

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_parts = " ".join(captured_cmd[0])
        assert "--no-banner" in cmd_parts

    def test_command_includes_redact(self, monkeypatch):
        captured_cmd = []

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_parts = " ".join(captured_cmd[0])
        assert "--redact" in cmd_parts

    def test_command_includes_config_path(self, monkeypatch):
        captured_cmd = []

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_parts = " ".join(captured_cmd[0])
        assert "-c" in cmd_parts or "--config" in cmd_parts

    def test_command_includes_report_format_json(self, monkeypatch):
        captured_cmd = []

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_parts = " ".join(captured_cmd[0])
        assert "--report-format json" in cmd_parts

    def test_command_uses_pnpm_dlx(self, monkeypatch):
        captured_cmd = []
        _orig_which = shutil.which

        def fake_which(name):
            if name == "gitleaks":
                return None
            return _orig_which(name)

        def fake_run(cmd, **kwargs):
            captured_cmd.append(cmd)
            return _make_empty_output()

        monkeypatch.setattr(shutil, "which", fake_which)
        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        checker.run()
        cmd_str = " ".join(captured_cmd[0])
        assert "pnpm" in cmd_str and "dlx" in cmd_str and "gitleaks" in cmd_str


class TestErrorHandling:
    def test_gitleaks_not_found_reports_warning(self, monkeypatch):
        def fake_run(*args, **kwargs):
            raise FileNotFoundError("pnpm not found")

        monkeypatch.setattr(subprocess, "run", fake_run)
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 1
        assert report.findings[0].severity == "warning"

    def test_gitleaks_generic_error_reports_warning(self, monkeypatch):
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: _make_error_output("gitleaks internal error"))
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 1
        assert report.findings[0].severity == "warning"

    def test_gitleaks_returns_invalid_json_reports_warning(self, monkeypatch):
        result = MagicMock(spec=subprocess.CompletedProcess)
        result.returncode = 1
        result.stdout = "not json"
        result.stderr = ""
        monkeypatch.setattr(subprocess, "run", lambda *a, **kw: result)
        checker = Secrets(stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert len(report.findings) == 1
        assert report.findings[0].severity == "warning"


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "secrets" in names
