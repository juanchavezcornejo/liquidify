"""Unit tests for scripts/checks/supply_chain_governance.py · LQ-70B B13."""

import json
from pathlib import Path

from scripts.checks.supply_chain_governance import SupplyChainGovernance

REPO_ROOT = Path(__file__).resolve().parent.parent

GOOD_DEPENDABOT = (
    'version: 2\nupdates:\n'
    '  - package-ecosystem: "npm"\n    directory: "/"\n'
    '  - package-ecosystem: "github-actions"\n    directory: "/"\n'
)


def _setup(tmp_path, *, dependabot: str | None, overrides):
    pkg = {"name": "root"}
    if overrides is not None:
        pkg["pnpm"] = {"overrides": overrides}
    (tmp_path / "package.json").write_text(json.dumps(pkg))
    if dependabot is not None:
        gh = tmp_path / ".github"
        gh.mkdir(parents=True, exist_ok=True)
        (gh / "dependabot.yml").write_text(dependabot)


class TestRun:
    def test_full_governance_passes(self, monkeypatch, tmp_path):
        _setup(tmp_path, dependabot=GOOD_DEPENDABOT, overrides={})
        monkeypatch.chdir(tmp_path)
        assert SupplyChainGovernance().run([]) == []

    def test_missing_dependabot_flagged(self, monkeypatch, tmp_path):
        _setup(tmp_path, dependabot=None, overrides={})
        monkeypatch.chdir(tmp_path)
        reports = SupplyChainGovernance().run([])
        assert any("dependabot.yml is missing" in r.message for r in reports)

    def test_missing_ecosystem_flagged(self, monkeypatch, tmp_path):
        only_npm = 'version: 2\nupdates:\n  - package-ecosystem: "npm"\n'
        _setup(tmp_path, dependabot=only_npm, overrides={})
        monkeypatch.chdir(tmp_path)
        reports = SupplyChainGovernance().run([])
        assert any("github-actions" in r.message for r in reports)

    def test_missing_overrides_flagged(self, monkeypatch, tmp_path):
        _setup(tmp_path, dependabot=GOOD_DEPENDABOT, overrides=None)
        monkeypatch.chdir(tmp_path)
        reports = SupplyChainGovernance().run([])
        assert any("pnpm.overrides" in r.message for r in reports)

    def test_no_root_manifest_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert SupplyChainGovernance().run([]) == []


class TestRealTree:
    def test_real_repo_governance_present(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert SupplyChainGovernance().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert SupplyChainGovernance.name == "supply_chain_governance"
        assert SupplyChainGovernance.stage == "pre-push"
        assert SupplyChainGovernance.default_severity == "error"
