import json
import subprocess

import pytest

from scripts.ci.select_packages import select, selected_packages
from scripts.checks.typecheck import Typecheck

BASE = "a" * 40
HEAD = "b" * 40


@pytest.mark.parametrize("tier,filename,prefix,names", [
    ("patch", "Button.tsx", "", ["react"]),
    ("patch", "index.ts", "...", ["mcp", "playground", "react"]),
    ("minor", "Button.tsx", "...", ["mcp", "playground", "react"]),
])
def test_turbo_diff_and_dependents(monkeypatch, tier, filename, prefix, names):
    def output(cmd, **kwargs):
        if cmd[0] == "git":
            assert cmd[-2:] == [BASE, HEAD]
            return f"packages/@liquidify/react/src/{filename}\0.changeset/bump.md\0"
        assert f"--filter={prefix}[{BASE}...{HEAD}]" in cmd
        return json.dumps({"packages": {"items": [{"name": f"@liquidify/{name}"} for name in names]}})

    monkeypatch.setattr(subprocess, "check_output", output)
    assert select(BASE, HEAD, tier) == ",".join(names)


@pytest.mark.parametrize("path", [
    "pnpm-lock.yaml", "packages/@liquidify/react/package.json",
    "tests/regression/case.tsx", "packages/@liquidify/react/src/Button.tsx",
])
def test_shared_or_unreadable_graph_falls_back_to_all(monkeypatch, path):
    monkeypatch.setattr(subprocess, "check_output", lambda *args, **kwargs: path)
    assert select(BASE, HEAD, "patch") == "all"
    assert select(BASE, HEAD, "major") == "all"
    assert select("", HEAD, "patch") == "all"


def test_typecheck_uses_ci_scope_and_restored_builds(monkeypatch):
    monkeypatch.setenv("LQ_CI_PACKAGES", "react,playground")

    def run(cmd, **kwargs):
        assert cmd == [
            "pnpm", "exec", "turbo", "run", "typecheck", "--only",
            "--filter=@liquidify/playground", "--filter=@liquidify/react",
        ]
        return subprocess.CompletedProcess(cmd, 0)

    monkeypatch.setattr(subprocess, "run", run)
    assert Typecheck().run().passed


@pytest.mark.parametrize("value", ["", "unknown", "playground", "react,unknown"])
def test_invalid_scope_fails_closed(monkeypatch, value):
    monkeypatch.setenv("LQ_CI_PACKAGES", value)
    with pytest.raises(ValueError):
        selected_packages()
