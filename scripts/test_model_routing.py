"""Unit tests for scripts/checks/model_routing.py · LQ-70B B20."""

from pathlib import Path

from scripts.checks.model_routing import VALID_TIERS, ModelRouting, _model_field, _tier_of

REPO_ROOT = Path(__file__).resolve().parent.parent
AGENTS_DIR = REPO_ROOT / ".claude" / "agents"


def _agent(tmp_path, name: str, body: str) -> Path:
    d = tmp_path / ".claude" / "agents"
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{name}.md").write_text(body)
    return Path(".claude/agents") / f"{name}.md"


class TestTierOf:
    def test_bare_alias(self):
        assert _tier_of("opus") == "opus"
        assert _tier_of("sonnet") == "sonnet"
        assert _tier_of("haiku") == "haiku"

    def test_versioned_alias_any_version(self):
        assert _tier_of("claude-opus-4-7") == "opus"
        assert _tier_of("claude-opus-4-8") == "opus"
        assert _tier_of("claude-sonnet-4-6") == "sonnet"
        assert _tier_of("claude-haiku-4-5") == "haiku"

    def test_unknown_tier(self):
        assert _tier_of("gpt-4") is None
        assert _tier_of("sonet") is None  # typo

    def test_model_field_parse(self):
        assert _model_field("---\nname: x\nmodel: opus\n---\n") == "opus"
        assert _model_field('model: "claude-haiku-4-5"\n') == "claude-haiku-4-5"
        assert _model_field("name: x\n") is None


class TestRun:
    def test_bare_alias_passes(self, monkeypatch, tmp_path):
        rel = _agent(tmp_path, "ok", "---\nname: ok\nmodel: opus\n---\n")
        monkeypatch.chdir(tmp_path)
        assert ModelRouting().run([rel]) == []

    def test_versioned_alias_passes(self, monkeypatch, tmp_path):
        rel = _agent(tmp_path, "ok", "---\nname: ok\nmodel: claude-sonnet-4-6\n---\n")
        monkeypatch.chdir(tmp_path)
        assert ModelRouting().run([rel]) == []

    def test_unknown_model_blocked(self, monkeypatch, tmp_path):
        rel = _agent(tmp_path, "bad", "---\nname: bad\nmodel: gpt-4\n---\n")
        monkeypatch.chdir(tmp_path)
        reports = ModelRouting().run([rel])
        assert len(reports) == 1
        assert "no valid routing tier" in reports[0].message

    def test_missing_model_blocked(self, monkeypatch, tmp_path):
        rel = _agent(tmp_path, "nomodel", "---\nname: nomodel\n---\n")
        monkeypatch.chdir(tmp_path)
        assert any("no `model:` field" in r.message for r in ModelRouting().run([rel]))


class TestRealAgents:
    def test_all_real_agents_route_to_a_tier(self):
        files = sorted(AGENTS_DIR.glob("*.md"))
        assert files, "expected .claude/agents/*.md to exist"
        offenders = [f"{f.name}: {_model_field(f.read_text())}" for f in files
                     if _tier_of(_model_field(f.read_text()) or "") not in VALID_TIERS]
        assert not offenders, f"agents with no valid routing tier: {offenders}"


class TestMetadata:
    def test_name_stage_severity(self):
        assert ModelRouting.name == "model_routing"
        assert ModelRouting.stage == "pre-commit"
        assert ModelRouting.default_severity == "error"
