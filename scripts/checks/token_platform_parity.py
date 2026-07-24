"""LQ-70B · B15 · checker: token_platform_parity.py

Cross-platform token-key parity (the L180 / L7 class).

The platforms must emit the **same set** of ``--lq-*`` custom properties — a key
present on iOS but absent on macOS means a component that reads it renders
unstyled on the divergent platform, and no gate noticed the macOS palette was
~72 keys short. This compares the emitted key *sets* of every platform's built
``variables.css`` and fails on **any** asymmetry.

Strict, no allowlist: the two gaps that existed when this gate was written are
now fixed at the source — the macOS system palette was authored (parity with
iOS/iPadOS, L7/L180) and the stale deleted-L4 engine keys
(``chromatic-offset`` / ``fresnel-power``) were removed from iPadOS/macOS
(L172). All three platforms now emit an identical key set, so the gate guards
that invariant with no exceptions.

Source of truth: the built ``build/web/<platform>/variables.css`` (the exact
emitted output). That tree is gitignored, so it is absent on a Python-only
runner unless the tokens package has been built first.

P0.B3: a checker that silently returns ``[]`` when its input artifact is
missing (or only partially built) lets a never-run or interrupted build pass
the gate as if the platforms were at parity — "not enough platforms built to
compare" is a different fact from "the platforms are at parity", and the gate
must say so loudly (an error report) rather than no-op. Callers that only have
a Python runner (no token build) must build the tokens package first, exactly
as ``.githooks/pre-push`` already does.

Stage: pre-push.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

BUILD_WEB = "packages/@liquidify/tokens/build/web"
PLATFORMS = ("ios", "ipados", "macos")

_VAR_RE = re.compile(r"(--lq-[a-z0-9-]+)\s*:")


class TokenPlatformParity(Checker):
    name = "token_platform_parity"
    stage = "pre-push"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        cwd = Path.cwd()
        root = cwd / BUILD_WEB

        def _absent_build_report(message: str) -> list[Report]:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=message,
                    file=Path(BUILD_WEB),
                    fix="Run `pnpm --filter @liquidify/tokens build` to produce all platform outputs before this gate runs",
                )
            ]

        if not root.is_dir():
            return _absent_build_report(
                f"{BUILD_WEB} is absent — cannot verify token platform parity "
                "because no platform has been built (P0.B3: a missing build is "
                "an error, not silent parity)"
            )

        keys: dict[str, set[str]] = {}
        for plat in PLATFORMS:
            css = root / plat / "variables.css"
            if css.is_file():
                try:
                    keys[plat] = set(_VAR_RE.findall(css.read_text(encoding="utf-8")))
                except OSError:  # pragma: no cover
                    continue
        if len(keys) < 2:
            built = ", ".join(sorted(keys)) or "none"
            return _absent_build_report(
                f"only {len(keys)} platform(s) built ({built}) — cannot verify token "
                "platform parity from a partial build (P0.B3: a partial build is an "
                "error, not silent parity)"
            )

        union: set[str] = set().union(*keys.values())
        reports: list[Report] = []
        for plat, present in keys.items():
            missing = sorted(union - present)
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
                        fix="Add the keys to this platform's source tokens (or remove them from the others)",
                    )
                )
        return reports
