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
    extract_ts_fences,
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
      <Button variant="borderedProminent">Hello</Button>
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
      <Button variant="primary">Hello</Button>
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

    def test_typecheck_success_yields_no_report(self, monkeypatch, tmp_path):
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
            staticmethod(lambda playground_dir, source: None),
        )
        assert PublicReadmeSmoke().run([]) == []
