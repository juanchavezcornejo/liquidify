"""LQ-70B · B6 · checker: browser_floor.py

Make the browserslist floor a real, enforced invariant (the L129 / L130 class).

The library ships raw modern CSS — `light-dark()` ×101 with no `@supports`
fallback and no CSS-lowering build — so its correctness depends *entirely* on
the declared browser floor staying at-or-above the version where that CSS
parses. Bucket A (commit 36fef62) raised the floor to exactly that baseline;
nothing stops a later edit from quietly lowering it again, which would
re-drop every wrapped colour/background on a third of the matrix. browserslist
today is inert metadata enforced by nothing.

This gate freezes two invariants:

1. **Floor floor.** Each browser in :data:`MIN_FLOOR` must be declared in the
   root `package.json` browserslist at-or-above its baseline version — the
   point where `light-dark()` and the rest of the shipped modern CSS is valid.
   Lowering or dropping one is an error (it reintroduces L129).

2. **Above-floor features are guarded.** A CSS feature that needs a *higher*
   version than the floor (e.g. `field-sizing: content`, Chrome 123 / Safari
   18.4 — above the Safari 17.5 floor) must be wrapped in an `@supports` block
   so it degrades. Shipping such a feature with its guard removed is an error
   (the L131 class). This is a file-level guard-presence check, not a
   per-occurrence containment parse.

Stage: pre-push — the floor is a whole-repo invariant; the gate reads the root
manifest and the shipped stylesheets directly rather than keying off the staged
set, so it cannot be evaded by touching an unrelated file.
"""

import json
import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# The modern-CSS baseline the shipped stylesheets require. `light-dark()` is the
# binding constraint: it is valid from Chrome/Edge 123, Safari/iOS 17.5, Firefox
# 120 (assessment L145). The floor must never drop below these.
MIN_FLOOR: dict[str, float] = {
    "Safari": 17.5,
    "iOS": 17.5,
    "Chrome": 123,
    "Edge": 123,
    "Firefox": 120,
}

# Features used in the shipped CSS that require a version ABOVE the floor and so
# must be `@supports`-guarded. Each entry: (declaration token to find, the
# `@supports (<feature>` guard token that must also be present, human note).
ABOVE_FLOOR_FEATURES: list[tuple[str, str, str]] = [
    (
        "field-sizing: content",
        "@supports (field-sizing: content)",
        "field-sizing: content auto-grow baselines at Chrome 123 / Safari 18.4 — above the Safari 17.5 floor (L131)",
    ),
]

CSS_FILES = (
    "packages/@liquidify/react/src/styles.css",
    "packages/@liquidify/glass/src/glass.css",
)

_BROWSERSLIST_ENTRY_RE = re.compile(r"^([A-Za-z][A-Za-z ]*?)\s*(>=|>)\s*([\d.]+)$")


def _parse_browserslist(entries: list[str]) -> dict[str, float]:
    """Map declared `"<Browser> >= <ver>"` entries → minimum version float."""
    floors: dict[str, float] = {}
    for raw in entries:
        m = _BROWSERSLIST_ENTRY_RE.match(raw.strip())
        if not m:
            continue
        browser, _op, ver = m.group(1).strip(), m.group(2), m.group(3)
        try:
            floors[browser] = float(ver)
        except ValueError:
            continue
    return floors


class BrowserFloor(Checker):
    name = "browser_floor"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        cwd = Path.cwd()

        reports.extend(self._check_floor(cwd))
        reports.extend(self._check_above_floor_features(cwd))
        return reports

    def _check_floor(self, cwd: Path) -> list[Report]:
        manifest = cwd / "package.json"
        if not manifest.is_file():
            return []
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as e:  # pragma: no cover
            return [Report(checker=self.name, severity="error",
                           message=f"could not parse root package.json: {e}", file=Path("package.json"))]

        bl = data.get("browserslist")
        if not isinstance(bl, list):
            return [Report(
                checker=self.name, severity="error",
                message="root package.json has no `browserslist` array — the modern-CSS floor is undefined (L130).",
                file=Path("package.json"),
            )]

        declared = _parse_browserslist(bl)
        out: list[Report] = []
        for browser, baseline in MIN_FLOOR.items():
            if browser not in declared:
                out.append(Report(
                    checker=self.name, severity="error",
                    message=(f"browserslist drops '{browser}' — the shipped CSS floor must keep it at "
                             f">= {baseline:g} (light-dark() baseline). Dropping it is a support regression (L129)."),
                    file=Path("package.json"),
                    fix=f'Keep "{browser} >= {baseline:g}" in browserslist',
                ))
            elif declared[browser] < baseline:
                out.append(Report(
                    checker=self.name, severity="error",
                    message=(f"browserslist lowers '{browser}' to {declared[browser]:g}, below the {baseline:g} "
                             f"light-dark() baseline — every wrapped colour/background is dropped at parse on the "
                             f"gap versions (L129)."),
                    file=Path("package.json"),
                    fix=f'Raise to at least "{browser} >= {baseline:g}" or ship a CSS-lowering build',
                ))
        return out

    def _check_above_floor_features(self, cwd: Path) -> list[Report]:
        out: list[Report] = []
        for rel in CSS_FILES:
            path = cwd / rel
            if not path.is_file():
                continue
            try:
                css = path.read_text(encoding="utf-8")
            except OSError:  # pragma: no cover
                continue
            for token, guard, note in ABOVE_FLOOR_FEATURES:
                if token in css and guard not in css:
                    out.append(Report(
                        checker=self.name, severity="error",
                        message=(f"{rel}: uses `{token}` without its `{guard}` guard — {note}."),
                        file=Path(rel),
                        fix=f"Wrap the above-floor declaration in `{guard} {{ … }}`",
                    ))
        return out
