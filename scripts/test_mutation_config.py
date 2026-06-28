"""Unit tests for scripts/checks/mutation_config.py · LQ-70B B7."""

import json
from pathlib import Path

from scripts.checks.mutation_config import MutationConfig

REPO_ROOT = Path(__file__).resolve().parent.parent

GOOD_CONF = {"testRunner": "vitest", "mutate": ["src/**/*.ts"]}
GOOD_PKG = {
    "name": "@liquidify/react",
    "scripts": {"mutation": "stryker run"},
    "devDependencies": {"@stryker-mutator/core": "^9", "@stryker-mutator/vitest-runner": "^9"},
}


def _react(tmp_path, *, conf=GOOD_CONF, pkg=GOOD_PKG):
    d = tmp_path / "packages/@liquidify/react"
    d.mkdir(parents=True)
    (d / "package.json").write_text(json.dumps(pkg))
    if conf is not None:
        (d / "stryker.conf.json").write_text(json.dumps(conf))


class TestRun:
    def test_full_wiring_passes(self, monkeypatch, tmp_path):
        _react(tmp_path)
        monkeypatch.chdir(tmp_path)
        assert MutationConfig().run([]) == []

    def test_missing_conf_flagged(self, monkeypatch, tmp_path):
        _react(tmp_path, conf=None)
        monkeypatch.chdir(tmp_path)
        assert any("is missing" in r.message for r in MutationConfig().run([]))

    def test_wrong_runner_flagged(self, monkeypatch, tmp_path):
        _react(tmp_path, conf={"testRunner": "jest", "mutate": ["src/**"]})
        monkeypatch.chdir(tmp_path)
        assert any("must be 'vitest'" in r.message for r in MutationConfig().run([]))

    def test_missing_mutation_script_flagged(self, monkeypatch, tmp_path):
        _react(tmp_path, pkg={**GOOD_PKG, "scripts": {}})
        monkeypatch.chdir(tmp_path)
        assert any("mutation` script" in r.message for r in MutationConfig().run([]))

    def test_missing_devdep_flagged(self, monkeypatch, tmp_path):
        _react(tmp_path, pkg={**GOOD_PKG, "devDependencies": {}})
        monkeypatch.chdir(tmp_path)
        reports = MutationConfig().run([])
        assert any("orphaned" in r.message for r in reports)

    def test_no_react_pkg_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert MutationConfig().run([]) == []


class TestRealTree:
    def test_real_react_mutation_wired(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert MutationConfig().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert MutationConfig.name == "mutation_config"
        assert MutationConfig.stage == "pre-push"
        assert MutationConfig.default_severity == "error"
