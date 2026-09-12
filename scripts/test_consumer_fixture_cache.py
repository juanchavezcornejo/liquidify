"""Consumer installation uses a disposable cache, independent of user npm state."""
from types import SimpleNamespace

from scripts.checks import _consumer_fixture as fixture


def test_npm_installs_share_only_the_run_owned_cache(tmp_path, monkeypatch):
    monkeypatch.setattr(fixture, "_tmp_root", tmp_path / "run")
    calls = []

    def run(command, **kwargs):
        calls.append((command, kwargs))
        return SimpleNamespace(returncode=0, stdout="", stderr="")

    monkeypatch.setattr(fixture.subprocess, "run", run)
    for name in ("vite", "next"):
        assert fixture._install(tmp_path / name, "npm") is None
    for command, options in calls:
        assert command[command.index("--cache") + 1] == str(tmp_path / "run" / "npm-cache")
        assert options["cwd"] in (tmp_path / "vite", tmp_path / "next")
    assert len(calls) == 2
