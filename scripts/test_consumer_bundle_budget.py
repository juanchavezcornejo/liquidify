"""Packed CodeBlock costs must exclude React and enforce both asset budgets."""
import gzip
import json

from scripts.checks import _consumer_fixture as fixture
from scripts.checks import consumer_bundle_budget as budget


def assets(tmp_path, *, entry_modules=None):
    (tmp_path / "entry.js").write_bytes(b"component entry")
    (tmp_path / "chunk-vendor.js").write_bytes(b"React runtime" * 1000)
    (tmp_path / "index.css").write_bytes(b".lq-code-block{display:flex}")
    (tmp_path / "probe-modules.json").write_text(json.dumps({
        "entry": entry_modules or ["/node_modules/@liquidify/react/dist/entries/code-block.js"],
        "vendor": ["/node_modules/react/index.js"],
    }))


def test_measurement_excludes_vendor_and_retains_aggregate_css(tmp_path):
    assets(tmp_path)
    result = fixture._collect_probe_result("code-block", tmp_path)
    assert result.ok
    assert result.gzip_bytes == len(gzip.compress(b"component entry", compresslevel=9, mtime=0))
    assert result.vendor_gzip_bytes > 0
    assert result.css_gzip_bytes == len(gzip.compress((tmp_path / "index.css").read_bytes(), compresslevel=9, mtime=0))
    assert not result.includes_shiki


def test_react_in_entry_is_not_misreported_as_small_component(tmp_path):
    assets(tmp_path, entry_modules=["/node_modules/react-dom/client.js"])
    result = fixture._collect_probe_result("code-block", tmp_path)
    assert not result.ok
    assert "vendor modules leaked" in result.error


def test_optional_highlighter_is_detected_from_actual_modules(tmp_path):
    assets(tmp_path, entry_modules=["/node_modules/.pnpm/shiki@4.3.1/node_modules/shiki/index.mjs"])
    assert fixture._collect_probe_result("code-block", tmp_path).includes_shiki


def test_missing_entry_css_or_inventory_does_not_pass(tmp_path):
    for missing in ["entry.js", "index.css", "probe-modules.json", "chunk-vendor.js"]:
        assets(tmp_path)
        (tmp_path / missing).unlink()
        assert not fixture._collect_probe_result("code-block", tmp_path).ok, missing


def check(monkeypatch, **overrides):
    values = dict(component="code-block", ok=True, gzip_bytes=100, css_gzip_bytes=100)
    values.update(overrides)
    monkeypatch.setattr(budget, "PROBE_COMPONENTS", {"code-block": ("code-block", "")})
    monkeypatch.setattr(budget, "BUDGETS", {"code-block": 200})
    monkeypatch.setattr(budget, "CSS_BUDGETS", {"code-block": 200})
    monkeypatch.setattr(budget, "build_entry_probes", lambda _: {"code-block": fixture.ProbeResult(**values)})
    return budget.ConsumerBundleBudget(stage="pre-push").run()


def test_js_and_css_limits_are_independent(monkeypatch):
    assert check(monkeypatch).passed
    assert not check(monkeypatch, gzip_bytes=201).passed
    report = check(monkeypatch, css_gzip_bytes=201)
    assert not report.passed
    assert any("aggregate stylesheet" in f.message for f in report.findings)


def test_missing_css_and_optional_highlighter_fail_the_gate(monkeypatch):
    assert not check(monkeypatch, css_gzip_bytes=None).passed
    assert not check(monkeypatch, includes_shiki=True).passed
