"""Unit tests for scripts/checks/public_readme_smoke.py · LQ-audit P0.B2.

Structural checks (fence extraction, CSS-import presence, removed-symbol
detection, missing-build reporting) run without any real `tsc` invocation.
The actual `pnpm exec tsc` subprocess path is exercised only indirectly via
`_typecheck`'s signature — spawning a real TypeScript compile in a unit test
would make this suite slow and environment-dependent, so it is monkeypatched
to a stub in the checker-level tests here.
"""

import json
from pathlib import Path

from scripts.checks.public_readme_smoke import (
    PublicReadmeSmoke,
    classify_site_errors,
    extract_ts_fences,
    iter_site_fences,
    resolve_site_docs_root,
    strip_css_imports,
)

GOOD_README = """# @liquidify/react

## Usage

```tsx
import { Button, Theme } from '@liquidify/react';
import '@liquidify/react/styles.css';

function App() {
  return (
    <Theme type="dark">
      <Button aria-label="Hello" variant="borderedProminent">Hello</Button>
    </Theme>
  );
}
```
"""

BROKEN_README = """# @liquidify/react

```tsx
import { GlassRoot } from '@liquidify/glass';
import { Button } from '@liquidify/react';

function App() {
  return (
    <GlassRoot>
      <Button aria-label="Hello" variant="primary">Hello</Button>
    </GlassRoot>
  );
}
```
"""

NO_FENCE_README = "# @liquidify/react\n\nNo code here.\n"


class TestExtractTsFences:
    def test_extracts_tsx_fence(self):
        fences = extract_ts_fences(GOOD_README)
        assert len(fences) == 1
        assert "Theme" in fences[0]

    def test_ignores_non_ts_fences(self):
        text = "```bash\npnpm add @liquidify/react\n```\n"
        assert extract_ts_fences(text) == []

    def test_multiple_fences(self):
        text = "```ts\nconst a = 1\n```\n\n```tsx\nconst b = <div />\n```\n"
        assert len(extract_ts_fences(text)) == 2


class TestStripCssImports:
    def test_strips_bare_css_import(self):
        src = "import '@liquidify/react/styles.css';\nconst x = 1\n"
        stripped = strip_css_imports(src)
        assert "styles.css" not in stripped
        assert "const x = 1" in stripped

    def test_leaves_non_css_imports_alone(self):
        src = "import { Button } from '@liquidify/react';\n"
        assert strip_css_imports(src) == src


PACKAGE_JSON_EXPORTS = {
    "exports": {
        ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
        "./styles.css": "./dist/index.css",
    }
}


def _write_readme(tmp_path: Path, text: str) -> Path:
    readme_dir = tmp_path / "packages/@liquidify/react"
    readme_dir.mkdir(parents=True, exist_ok=True)
    readme = readme_dir / "README.md"
    readme.write_text(text)
    return readme


def _write_package_json(tmp_path: Path) -> Path:
    package_dir = tmp_path / "packages/@liquidify/react"
    package_dir.mkdir(parents=True, exist_ok=True)
    package_json = package_dir / "package.json"
    package_json.write_text(json.dumps(PACKAGE_JSON_EXPORTS))
    return package_json


class TestPublicReadmeSmokeChecker:
    def test_missing_readme_is_noop(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        assert PublicReadmeSmoke().run([]) == []

    def test_no_fence_is_flagged(self, monkeypatch, tmp_path):
        _write_readme(tmp_path, NO_FENCE_README)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        assert len(reports) == 1
        assert "no" in reports[0].message.lower() and "fenced" in reports[0].message.lower()

    def test_missing_stylesheet_import_is_flagged(self, monkeypatch, tmp_path):
        text = "```tsx\nimport { Button } from '@liquidify/react';\n```\n"
        _write_readme(tmp_path, text)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        assert any("styles.css" in r.message for r in reports)

    def test_removed_glassroot_symbol_is_flagged(self, monkeypatch, tmp_path):
        _write_readme(tmp_path, BROKEN_README)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        messages = " ".join(r.message for r in reports)
        assert "GlassRoot" in messages

    def test_missing_package_json_exports_is_flagged(self, monkeypatch, tmp_path):
        _write_readme(tmp_path, GOOD_README)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        messages = " ".join(r.message for r in reports)
        assert "exports" in messages

    def test_missing_dist_types_is_flagged_and_short_circuits(self, monkeypatch, tmp_path):
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        assert any("dist/index.d.ts" in r.message for r in reports)

    def test_present_css_but_missing_dist_css_file_is_flagged(self, monkeypatch, tmp_path):
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README)
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        assert any("dist/index.css" in r.message for r in reports)

    def test_clean_readme_with_built_dist_and_passing_typecheck(self, monkeypatch, tmp_path):
        react_dir = tmp_path / "packages/@liquidify/react"
        dist = react_dir / "dist"
        dist.mkdir(parents=True)
        (dist / "index.d.ts").write_text("export {}\n")
        (dist / "index.css").write_text("")
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README)
        # No apps/playground dir in this fake tree — checker should skip the
        # tsc step gracefully rather than crash.
        monkeypatch.chdir(tmp_path)
        reports = PublicReadmeSmoke().run([])
        assert reports == []

    def test_typecheck_failure_is_reported(self, monkeypatch, tmp_path):
        react_dir = tmp_path / "packages/@liquidify/react"
        dist = react_dir / "dist"
        dist.mkdir(parents=True)
        (dist / "index.d.ts").write_text("export {}\n")
        (dist / "index.css").write_text("")
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README)
        playground_dir = tmp_path / "apps/playground"
        playground_dir.mkdir(parents=True)
        monkeypatch.chdir(tmp_path)

        monkeypatch.setattr(
            PublicReadmeSmoke,
            "_typecheck",
            staticmethod(lambda playground_dir, source: "TS2307: Cannot find module"),
        )
        reports = PublicReadmeSmoke().run([])
        assert any("typecheck" in r.message.lower() for r in reports)

    def test_typechecks_independent_readme_examples(self, monkeypatch, tmp_path):
        react_dir = tmp_path / "packages/@liquidify/react"
        dist = react_dir / "dist"
        dist.mkdir(parents=True)
        (dist / "index.d.ts").write_text("export {}\n")
        (dist / "index.css").write_text("")
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README + "\n```ts\nimport { Button } from '@liquidify/react/button'\n```\n")
        playground_dir = tmp_path / "apps/playground"
        playground_dir.mkdir(parents=True)
        monkeypatch.chdir(tmp_path)

        sources = []
        monkeypatch.setattr(
            PublicReadmeSmoke,
            "_typecheck",
            staticmethod(lambda playground_dir, source: sources.append(source)),
        )
        assert PublicReadmeSmoke().run([]) == []
        assert len(sources) == 2
        assert "@liquidify/react/button" not in sources[0]
        assert "@liquidify/react/button" in sources[1]


# --- Site-MDX coverage (§14: every doc example run against the package) -------

def _write_site_doc(site_root: Path, rel: str, text: str) -> Path:
    p = site_root / "content/docs" / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)
    return p


class TestResolveSiteDocsRoot:
    def test_env_var_wins_when_docs_present(self, monkeypatch, tmp_path):
        site = tmp_path / "my-site"
        (site / "content/docs").mkdir(parents=True)
        monkeypatch.setenv("LQ_SITE_PATH", str(site))
        assert resolve_site_docs_root(tmp_path) == site

    def test_env_var_without_docs_dir_is_none(self, monkeypatch, tmp_path):
        site = tmp_path / "my-site"
        site.mkdir()
        monkeypatch.setenv("LQ_SITE_PATH", str(site))
        assert resolve_site_docs_root(tmp_path) is None

    def test_default_sibling_when_unset(self, monkeypatch, tmp_path):
        monkeypatch.delenv("LQ_SITE_PATH", raising=False)
        repo = tmp_path / "liquidify"
        repo.mkdir()
        sibling = tmp_path / "liquidify-page"
        (sibling / "content/docs").mkdir(parents=True)
        assert resolve_site_docs_root(repo) == sibling

    def test_none_when_nothing_present(self, monkeypatch, tmp_path):
        monkeypatch.delenv("LQ_SITE_PATH", raising=False)
        repo = tmp_path / "liquidify"
        repo.mkdir()
        assert resolve_site_docs_root(repo) is None


class TestIterSiteFences:
    def test_extracts_each_fence_with_location(self, tmp_path):
        _write_site_doc(
            tmp_path,
            "getting-started/quick-start.mdx",
            "# Q\n\n```tsx\nimport { Button } from '@liquidify/react'\n```\n\n"
            "```tsx\nimport { Theme } from '@liquidify/react'\n```\n",
        )
        _write_site_doc(tmp_path, "no-code.mdx", "# no code here\n")
        fences = iter_site_fences(tmp_path)
        assert len(fences) == 2
        # each entry carries (relative_path, index, body)
        rels = {rel for rel, _idx, _body in fences}
        assert rels == {Path("content/docs/getting-started/quick-start.mdx")}
        assert {idx for _rel, idx, _body in fences} == {0, 1}

    def test_ignores_non_ts_fences(self, tmp_path):
        _write_site_doc(tmp_path, "install.mdx", "```sh\npnpm add x\n```\n")
        assert iter_site_fences(tmp_path) == []


class TestClassifySiteErrors:
    def test_ignores_external_and_local_module_not_found(self):
        out = (
            "a.tsx(4,24): error TS2307: Cannot find module 'react-router' or its corresponding type declarations.\n"
            "b.tsx(7,21): error TS2307: Cannot find module './App' or its corresponding type declarations.\n"
        )
        assert classify_site_errors(out) == []

    def test_ignores_non_gated_liquidify_module_not_found(self):
        # A secondary package the checker's env may not carry (motion) — a real
        # consumer installs it; a resolution miss here is an env gap, not drift.
        out = "a.tsx(1,57): error TS2307: Cannot find module '@liquidify/motion' or its corresponding type declarations.\n"
        assert classify_site_errors(out) == []

    def test_ignores_missing_declaration_file_ts7016(self):
        out = ("a.tsx(1,28): error TS7016: Could not find a declaration file for "
               "module 'react-dom/client'. '/x/client.js' implicitly has an 'any' type.\n")
        assert classify_site_errors(out) == []

    def test_ignores_cannot_find_name_placeholders(self):
        out = "a.tsx(6,26): error TS2552: Cannot find name 'loadSettings'. Did you mean 'settings'?\n"
        assert classify_site_errors(out) == []

    def test_reports_gated_surface_module_not_found(self):
        out = "a.tsx(1,1): error TS2307: Cannot find module '@liquidify/react/nope'.\n"
        real = classify_site_errors(out)
        assert len(real) == 1 and "@liquidify/react" in real[0]

    def test_reports_gated_surface_missing_declaration_ts7016(self):
        out = ("a.tsx(1,1): error TS7016: Could not find a declaration file for "
               "module '@liquidify/react'. implicitly has an 'any' type.\n")
        assert len(classify_site_errors(out)) == 1

    def test_reports_missing_export_and_prop_errors(self):
        out = (
            "a.tsx(1,10): error TS2305: Module '@liquidify/react' has no exported member 'GlassRoot'.\n"
            "b.tsx(3,9): error TS2322: Type 'string' is not assignable to type 'ButtonVariant'.\n"
        )
        real = classify_site_errors(out)
        assert len(real) == 2

    def test_empty_output_is_clean(self):
        assert classify_site_errors("") == []


class TestSiteCoverageInRun:
    def _seed_built_react(self, tmp_path: Path) -> None:
        react_dir = tmp_path / "packages/@liquidify/react"
        dist = react_dir / "dist"
        dist.mkdir(parents=True)
        (dist / "index.d.ts").write_text("export {}\n")
        (dist / "index.css").write_text("")
        _write_package_json(tmp_path)
        _write_readme(tmp_path, GOOD_README)
        (tmp_path / "apps/playground").mkdir(parents=True)

    def test_site_typecheck_failure_is_reported(self, monkeypatch, tmp_path):
        self._seed_built_react(tmp_path)
        site = tmp_path / "liquidify-page"
        _write_site_doc(
            site, "quick-start.mdx",
            "```tsx\nimport { Button } from '@liquidify/react'\n"
            "export const A = <Button variant=\"nope\" />\n```\n",
        )
        monkeypatch.setenv("LQ_SITE_PATH", str(site))
        monkeypatch.chdir(tmp_path)
        monkeypatch.setattr(
            PublicReadmeSmoke, "_typecheck",
            staticmethod(lambda playground_dir, source: None),
        )
        monkeypatch.setattr(
            PublicReadmeSmoke, "_typecheck_site",
            staticmethod(lambda playground_dir, fences:
                "f.tsx(2,10): error TS2322: Type 'string' is not assignable to type 'ButtonVariant'.\n"),
        )
        reports = PublicReadmeSmoke().run([])
        assert any("quick-start.mdx" in r.message or "site" in r.message.lower() for r in reports)
        assert any("ButtonVariant" in r.message for r in reports)

    def test_site_clean_yields_no_site_report(self, monkeypatch, tmp_path):
        self._seed_built_react(tmp_path)
        site = tmp_path / "liquidify-page"
        _write_site_doc(
            site, "quick-start.mdx",
            "```tsx\nimport { Button } from '@liquidify/react'\n```\n",
        )
        monkeypatch.setenv("LQ_SITE_PATH", str(site))
        monkeypatch.chdir(tmp_path)
        monkeypatch.setattr(
            PublicReadmeSmoke, "_typecheck",
            staticmethod(lambda playground_dir, source: None),
        )
        monkeypatch.setattr(
            PublicReadmeSmoke, "_typecheck_site",
            staticmethod(lambda playground_dir, fences: ""),
        )
        assert PublicReadmeSmoke().run([]) == []

    def test_no_site_configured_is_readme_only(self, monkeypatch, tmp_path):
        self._seed_built_react(tmp_path)
        monkeypatch.delenv("LQ_SITE_PATH", raising=False)
        monkeypatch.chdir(tmp_path)
        called = {"site": False}
        monkeypatch.setattr(
            PublicReadmeSmoke, "_typecheck",
            staticmethod(lambda playground_dir, source: None),
        )
        def _fail_site(playground_dir, fences):
            called["site"] = True
            return ""
        monkeypatch.setattr(PublicReadmeSmoke, "_typecheck_site", staticmethod(_fail_site))
        reports = PublicReadmeSmoke().run([])
        assert reports == []
        assert called["site"] is False
