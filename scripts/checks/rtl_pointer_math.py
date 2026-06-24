"""LQ-70B · B10 (lint half) · checker: rtl_pointer_math.py

Flag physical, LTR-anchored pointer math that breaks under ``dir=rtl`` (the L49
class).

A pointer-to-value computation like ``(clientX - rect.left) / width`` is
physically anchored to the left edge: under ``dir=rtl`` the CSS box mirrors but
the JS does not, so the slider fill / segmented thumb / toggle travel land on the
inverted end — a true functional break. The flow-relative form measures from the
inline-start edge (or inverts the fraction when the resolved direction is RTL).

The four components that ship this today (picker, segmented-control, slider,
toggle) are **grandfathered** — making their math flow-relative is the Bucket-C
C5 implementation sweep, explicitly out of Bucket B. Remove a component from
:data:`GRANDFATHERED` when C5 fixes it. The gate is green now and flags *new*
physical pointer math.

Scope note: this is the lint half of B10. The spec-section half (adding an RTL
section to ``spec_validate`` REQUIRED_SECTIONS) is deferred — it reshapes the
11-section schema and needs a human decision on the section name/position plus
edits to all 8 specs + the bible. Severity ``warning`` (CI ``--strict`` enforces).

Stage: pre-commit.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._component_ast import is_impl
from scripts.lib.report import Report

# Physical horizontal pointer math: `clientX - x.left`, `pageX - x.left`,
# `x.right - clientX`. The `.left`/`.right` anchor is what breaks under RTL.
PHYSICAL_POINTER_RE = re.compile(
    r"\b(?:clientX|pageX)\s*-\s*[\w.]+\.left\b"
    r"|\b[\w.]+\.right\s*-\s*[\w.]*\b(?:clientX|pageX)\b"
)

# Components whose physical pointer math is a known, C5-tracked RTL break.
GRANDFATHERED = frozenset({"picker", "segmented-control", "slider", "toggle"})


class RtlPointerMath(Checker):
    name = "rtl_pointer_math"
    file_globs = ("packages/@liquidify/react/src/components/*/*.tsx",)
    stage = "pre-commit"
    default_severity = "warning"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for path in files:
            comp = is_impl(path)
            if not comp or not path.exists() or comp in GRANDFATHERED:
                continue
            try:
                text = path.read_text(errors="replace")
            except OSError:  # pragma: no cover
                continue
            for lineno, line in enumerate(text.splitlines(), start=1):
                if PHYSICAL_POINTER_RE.search(line):
                    reports.append(Report(
                        checker=self.name, severity="warning",
                        message=(f"{comp}: physical LTR pointer math (e.g. `clientX - rect.left`) does not mirror "
                                 f"under dir=rtl — the fill/thumb lands on the inverted end (L49)."),
                        file=path,
                        line=lineno,
                        fix="Measure from the inline-start edge, or invert the fraction when the resolved direction is RTL",
                    ))
        return reports
