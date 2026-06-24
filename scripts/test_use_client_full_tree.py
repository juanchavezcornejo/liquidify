"""Unit tests for scripts/checks/use_client_full_tree.py · LQ-70B B18."""

from pathlib import Path

from scripts.checks.use_client_full_tree import UseClientFullTree

REPO_ROOT = Path(__file__).resolve().parent.parent


def _src(tmp_path, rel: str, content: str):
    p = tmp_path / "packages/@liquidify/react/src" / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content)


class TestRun:
    def test_client_feature_without_directive_flagged(self, monkeypatch, tmp_path):
        _src(tmp_path, "widget.tsx", "import { useState } from 'react'\nexport const W = () => useState(0)\n")
        monkeypatch.chdir(tmp_path)
        reports = UseClientFullTree().run([])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "full-tree invariant" in reports[0].message

    def test_client_feature_with_directive_passes(self, monkeypatch, tmp_path):
        _src(tmp_path, "widget.tsx", '"use client"\nimport { useState } from \'react\'\nexport const W = () => useState(0)\n')
        monkeypatch.chdir(tmp_path)
        assert UseClientFullTree().run([]) == []

    def test_pure_module_exempt(self, monkeypatch, tmp_path):
        _src(tmp_path, "tokens.ts", "export const TOKEN = '--lq-x'\n")
        monkeypatch.chdir(tmp_path)
        assert UseClientFullTree().run([]) == []

    def test_test_file_excluded(self, monkeypatch, tmp_path):
        _src(tmp_path, "widget.test.tsx", "import { useState } from 'react'\nuseState(0)\n")
        monkeypatch.chdir(tmp_path)
        assert UseClientFullTree().run([]) == []


class TestRealTree:
    def test_full_tree_is_rsc_safe(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        reports = UseClientFullTree().run([])
        assert reports == [], [str(r.file) for r in reports]


class TestMetadata:
    def test_name_stage_severity(self):
        assert UseClientFullTree.name == "use_client_full_tree"
        assert UseClientFullTree.stage == "pre-push"
        assert UseClientFullTree.default_severity == "error"
