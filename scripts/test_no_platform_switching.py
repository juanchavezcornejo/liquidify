from pathlib import Path

from scripts.checks.no_platform_switching import NoPlatformSwitching
from scripts.lib.report import CheckReport


def _run(files: list[Path]) -> CheckReport:
    return NoPlatformSwitching(changed_files=files, stage="pre-commit").run()


def _write(tmp_path: Path, rel: str, content: str) -> Path:
    p = tmp_path / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    return p


class TestValidCases:
    def test_no_changed_files(self):
        r = _run([])
        assert r.passed
        assert len(r.findings) == 0

    def test_clean_engine_source(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/l1-svg-filter.tsx",
            "const tokens = DEFAULT_ENGINE_TOKENS\nexport const x = 1\n",
        )
        r = _run([f])
        assert r.passed
        assert len(r.findings) == 0

    def test_clean_codegen(self, tmp_path):
        f = _write(
            tmp_path,
            "scripts/codegen/glass-engine.mjs",
            "const PLATFORMS = ['ios'];\nconst out = ':root { }';\n",
        )
        r = _run([f])
        assert r.passed

    def test_token_source_json_out_of_scope(self, tmp_path):
        # raw token JSON keeps platform folder names; not a text-ext we scan,
        # and the engine never reads them — must not be flagged.
        f = _write(
            tmp_path,
            "packages/@liquidify/tokens/src/raw/macos/glass-engine.json",
            '{ "data-platform": "macos" }',
        )
        r = _run([f])
        assert r.passed

    def test_out_of_scope_path(self, tmp_path):
        f = _write(tmp_path, "apps/playground/x.ts", "const a = 'data-platform'\n")
        r = _run([f])
        assert r.passed

    def test_test_file_exempt(self, tmp_path):
        # a *.test.ts in src may assert the vocabulary is absent
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/__tests__/material-tokens.test.ts",
            'expect(src).not.toContain("MATERIAL_TOKENS_BY_PLATFORM")\n',
        )
        r = _run([f])
        assert r.passed


class TestInvalidCases:
    def test_data_platform_selector_banned(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.css",
            ':root[data-platform="ios"] { --x: 1; }\n',
        )
        r = _run([f])
        assert not r.passed
        assert len(r.findings) == 1
        assert "data-platform" in r.findings[0].message
        assert r.findings[0].line == 1

    def test_by_platform_lookup_banned(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/generated/engine-tokens.generated.ts",
            "export const ENGINE_TOKENS_BY_PLATFORM = {}\n",
        )
        r = _run([f])
        assert not r.passed
        assert "_BY_PLATFORM" in r.findings[0].message

    def test_token_platform_type_banned(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/index.ts",
            "export type EngineTokenPlatform = 'ios'\n",
        )
        r = _run([f])
        assert not r.passed
        assert "TokenPlatform" in r.findings[0].message

    def test_codegen_data_platform_banned(self, tmp_path):
        f = _write(
            tmp_path,
            "scripts/codegen/material-tokens.mjs",
            'const sel = `:root[data-platform="${p}"]`;\n',
        )
        r = _run([f])
        assert not r.passed

    def test_mutation_observer_attribute_filter_banned(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/l1-svg-filter.tsx",
            'observer.observe(el, { attributeFilter: ["data-platform"] })\n',
        )
        r = _run([f])
        assert not r.passed

    def test_multiple_hits_each_reported(self, tmp_path):
        f = _write(
            tmp_path,
            "packages/@liquidify/glass/src/layers/generated/engine-tokens.generated.ts",
            "export const ENGINE_TOKENS_BY_PLATFORM = {}\n"
            "export type EngineTokenPlatform = keyof typeof ENGINE_TOKENS_BY_PLATFORM\n",
        )
        r = _run([f])
        assert not r.passed
        # line 1: _BY_PLATFORM ; line 2: _BY_PLATFORM + TokenPlatform
        assert len(r.findings) == 3


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers

        names = [c.name for c in discover_checkers()]
        assert "no_platform_switching" in names

    def test_checker_stages(self):
        assert "pre-commit" in NoPlatformSwitching.stages
        assert "pre-push" not in NoPlatformSwitching.stages

    def test_checker_severity(self):
        assert NoPlatformSwitching.severity == "error"

    def test_is_checker_subclass(self):
        from scripts.checks._base import Checker

        assert issubclass(NoPlatformSwitching, Checker)
