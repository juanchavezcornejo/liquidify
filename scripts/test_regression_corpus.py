"""Unit tests for scripts/checks/regression_corpus.py · LQ-70B B8."""

from pathlib import Path

from scripts.checks.regression_corpus import REGRESSION_DIR, RegressionCorpus

REPO_ROOT = Path(__file__).resolve().parent.parent

GOOD = "/**\n * RG-001 · guards X · LQ-70A\n */\nit('x', () => {})\n"


def _corpus(tmp_path, files: dict[str, str] | None):
    if files is None:
        return
    d = tmp_path / REGRESSION_DIR
    d.mkdir(parents=True)
    for name, content in files.items():
        (d / name).write_text(content)


class TestRun:
    def test_seeded_corpus_passes(self, monkeypatch, tmp_path):
        _corpus(tmp_path, {"RG-001-foo.test.tsx": GOOD, "README.md": "# corpus\n"})
        monkeypatch.chdir(tmp_path)
        assert RegressionCorpus().run([]) == []

    def test_missing_dir_flagged(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        reports = RegressionCorpus().run([])
        assert any("does not exist" in r.message for r in reports)

    def test_empty_corpus_flagged(self, monkeypatch, tmp_path):
        _corpus(tmp_path, {"README.md": "# corpus\n"})
        monkeypatch.chdir(tmp_path)
        reports = RegressionCorpus().run([])
        assert any("is empty" in r.message for r in reports)

    def test_bad_name_flagged(self, monkeypatch, tmp_path):
        _corpus(tmp_path, {"slider-bug.test.tsx": GOOD})
        monkeypatch.chdir(tmp_path)
        reports = RegressionCorpus().run([])
        assert any("must be named RG-" in r.message for r in reports)

    def test_missing_backlink_flagged(self, monkeypatch, tmp_path):
        _corpus(tmp_path, {"RG-002-bar.test.tsx": "it('x', () => {})\n"})
        monkeypatch.chdir(tmp_path)
        reports = RegressionCorpus().run([])
        assert any("no LQ-" in r.message for r in reports)


class TestRealCorpus:
    def test_real_corpus_is_valid(self, monkeypatch):
        monkeypatch.chdir(REPO_ROOT)
        assert RegressionCorpus().run([]) == []


class TestMetadata:
    def test_name_stage_severity(self):
        assert RegressionCorpus.name == "regression_corpus"
        assert RegressionCorpus.stage == "pre-push"
        assert RegressionCorpus.default_severity == "error"
