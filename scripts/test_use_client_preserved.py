"""Unit tests for scripts/checks/use_client_preserved.py · LQ-520 (ADR-0015, D5)."""
from pathlib import Path

from scripts.checks.use_client_preserved import UseClientPreserved


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return UseClientPreserved(changed_files=paths, stage="pre-commit").run()


GLASS = "packages/@liquidify/glass/src"


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert UseClientPreserved.name == "use_client_preserved"
        assert UseClientPreserved.stages == ["pre-commit"]


class TestBanned:
    def test_usestate_without_directive_blocked(self, tmp_path: Path) -> None:
        r = _run({f"{GLASS}/x.tsx": 'import { useState } from "react"\nexport const X = () => useState(0)\n'}, tmp_path)
        assert not r.passed

    def test_useglass_without_directive_blocked(self, tmp_path: Path) -> None:
        r = _run({f"{GLASS}/x.tsx": 'import { useGlass } from "./useGlass"\nuseGlass()\n'}, tmp_path)
        assert not r.passed

    def test_directive_after_imports_blocked(self, tmp_path: Path) -> None:
        # The directive must precede imports to take effect.
        r = _run({f"{GLASS}/x.tsx": 'import { useEffect } from "react"\n"use client"\nuseEffect(() => {})\n'}, tmp_path)
        assert not r.passed


class TestAllowed:
    def test_directive_first_passes(self, tmp_path: Path) -> None:
        r = _run(
            {f"{GLASS}/x.tsx": '"use client"\nimport { useState } from "react"\nexport const X = () => useState(0)\n'},
            tmp_path,
        )
        assert r.passed

    def test_single_quote_directive_passes(self, tmp_path: Path) -> None:
        r = _run({f"{GLASS}/x.tsx": "'use client'\nimport { useEffect } from 'react'\nuseEffect(() => {})\n"}, tmp_path)
        assert r.passed

    def test_directive_after_leading_comment_passes(self, tmp_path: Path) -> None:
        r = _run(
            {f"{GLASS}/x.tsx": '/** doc */\n"use client"\nimport { useRef } from "react"\nuseRef(null)\n'},
            tmp_path,
        )
        assert r.passed

    def test_server_safe_module_needs_no_directive(self, tmp_path: Path) -> None:
        # No client hooks → no directive required (pure layer builder).
        r = _run({f"{GLASS}/layers/l2.ts": "export const l2 = { vars: () => ({}) }\n"}, tmp_path)
        assert r.passed

    def test_barrel_reexport_needs_no_directive(self, tmp_path: Path) -> None:
        r = _run({f"{GLASS}/index.ts": 'export { X } from "./x"\n'}, tmp_path)
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run({f"{GLASS}/x.test.tsx": 'import { useState } from "react"\nuseState(0)\n'}, tmp_path)
        assert r.passed
