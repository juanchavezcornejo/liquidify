"""LQ-70B · B15 · checker: token_platform_parity.py

Cross-platform token-key parity (the L180 / L7 class).

The platforms must emit the **same set** of ``--lq-*`` custom properties — a key
present on iOS but absent on macOS means a component that reads it renders
unstyled on the divergent platform, and no gate noticed the macOS palette was
~72 keys short. This compares the emitted key *sets* of every platform's built
``variables.css`` and fails on any asymmetry that is not a documented, tracked
gap.

Two asymmetries exist today and are **allowlisted** (so the gate ships green and
guards *new* divergence) — each tagged with the ledger item that owns its fix:

  * ``--lq-color-system-*`` absent on **macOS** — the shallow macOS system
    palette (L7 / L180). Authoring the real ~72-key macOS palette is design work
    tracked separately; remove this allowance when it lands.
  * ``--lq-glass-engine-chromatic-offset`` / ``--lq-glass-engine-fresnel-power``
    absent on **iOS** — stale keys for the deleted L4 shader still carried by
    iPadOS/macOS (L172). iOS is correct; remove these from iPadOS/macOS source,
    then drop this allowance.

Source of truth: the built ``build/web/<platform>/variables.css`` (the exact
emitted output). That tree is gitignored and absent on a Python-only runner, so
the gate **no-ops when it is missing** (checks-self-test) and runs for real in
the CI verify job + local pre-push, where the build exists.

Stage: pre-push.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

BUILD_WEB = "packages/@liquidify/tokens/build/web"
PLATFORMS = ("ios", "ipados", "macos")

_VAR_RE = re.compile(r"(--lq-[a-z0-9-]+)\s*:")

# Stale deleted-L4-shader engine keys still emitted by iPadOS/macOS (L172).
STALE_L4_KEYS = frozenset(
    {"--lq-glass-engine-chromatic-offset", "--lq-glass-engine-fresnel-power"}
)


def _is_known_gap(key: str, missing_from: str) -> bool:
    """True when *key* being absent from platform *missing_from* is a tracked gap."""
    if missing_from == "macos" and key.startswith("--lq-color-system-"):
        return True  # L7 / L180 — shallow macOS system palette, unauthored
    if missing_from == "ios" and key in STALE_L4_KEYS:
        return True  # L172 — stale L4 keys, iOS correctly omits them
    return False


class TokenPlatformParity(Checker):
    name = "token_platform_parity"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        cwd = Path.cwd()
        root = cwd / BUILD_WEB
        if not root.is_dir():
            return []  # build absent (Python-only runner) — no-op

        keys: dict[str, set[str]] = {}
        for plat in PLATFORMS:
            css = root / plat / "variables.css"
            if css.is_file():
                try:
                    keys[plat] = set(_VAR_RE.findall(css.read_text(encoding="utf-8")))
                except OSError:  # pragma: no cover
                    continue
        if len(keys) < 2:
            return []  # not enough platforms built to compare

        union: set[str] = set().union(*keys.values())
        reports: list[Report] = []
        for plat, present in keys.items():
            missing = sorted(
                k for k in (union - present) if not _is_known_gap(k, plat)
            )
            if missing:
                shown = ", ".join(missing[:6]) + (" …" if len(missing) > 6 else "")
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"platform '{plat}' is missing {len(missing)} token key(s) present on "
                            f"other platforms — unstyled output where a component reads them (L180): {shown}"
                        ),
                        file=Path(BUILD_WEB) / plat / "variables.css",
                        fix="Add the keys to this platform's source tokens, or allowlist a tracked gap in token_platform_parity",
                    )
                )
        return reports
