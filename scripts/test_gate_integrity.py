import json
from unittest.mock import patch
from scripts.check import run_stage
from scripts.test_check import _WarningChecker, _CleanChecker

def run(checkers, **kwargs):
    with patch("scripts.check.discover_checkers", return_value=checkers):
        return run_stage("pre-commit", paths=[], no_build=True, json_output=True, **kwargs)

def test_missing_checker_fails(capsys):
    assert run([]) == 1
    assert json.loads(capsys.readouterr().out)["passed"] is False

def test_invalid_skip_fails():
    assert run([_CleanChecker], skip={"typo"}) == 1

def test_strict_json_matches_exit(capsys):
    assert run([_WarningChecker], strict=True) == 1
    assert json.loads(capsys.readouterr().out)["passed"] is False

def test_import_failure_fails(capsys):
    with patch("scripts.check.discover_checkers", side_effect=ImportError("broken checker")):
        assert run_stage("pre-commit", paths=[], no_build=True, json_output=True) == 1
    assert "broken checker" in capsys.readouterr().out
