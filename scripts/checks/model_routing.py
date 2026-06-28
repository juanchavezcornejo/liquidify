"""LQ-70B · B20 · checker: model_routing.py (s09 model-routing doctrine)

Make the s09 model-routing enforcement REAL (the L138 class).

`docs/s09-model-routing.md` §"How routing is verified" claims a static check
reads every `.claude/agents/*.md` frontmatter and asserts the `model:` field is
a valid routing tier. That check never existed — 5/9 agents drifted to aliases
the doc (as previously worded) called invalid. This checker is that missing
static check.

Per the routing doctrine, **the tier is what's enforced, not the version**: a
`model:` field must name one of the three tiers — ``opus`` / ``sonnet`` /
``haiku`` — either as the bare tier alias (canonical) or as a fully-versioned
``claude-<tier>-<version>`` form. A field that names no known tier (a typo, a
non-Claude model) or a missing field is an error.

Stage: pre-commit — an agent file is only mis-routed when it is edited, so the
staged-file model is the right scope; the whole set is conformant at HEAD.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

# The three routing tiers (s09's 80/15/5 budget). Version-agnostic.
VALID_TIERS = frozenset({"opus", "sonnet", "haiku"})

# `model:` line inside an agent's YAML frontmatter (value to end-of-line, sans
# surrounding quotes / trailing comment).
_MODEL_RE = re.compile(r"^model:\s*(.+?)\s*$", re.MULTILINE)

# The tier named by a model alias: the bare tier name, or the tier word in a
# `claude-<tier>-<version>` form. Anchored so it reads the leading tier token.
_TIER_RE = re.compile(r"^(?:claude-)?(opus|sonnet|haiku)\b")


def _model_field(text: str) -> str | None:
    m = _MODEL_RE.search(text)
    if not m:
        return None
    return m.group(1).strip().strip("\"'")


def _tier_of(model: str) -> str | None:
    m = _TIER_RE.match(model.strip())
    return m.group(1) if m else None


class ModelRouting(Checker):
    name = "model_routing"
    file_globs = (".claude/agents/*.md", ".opencode/agents/*.md")
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        tiers = ", ".join(sorted(VALID_TIERS))
        for path in files:
            if not path.exists():
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except OSError:  # pragma: no cover
                continue
            model = _model_field(text)
            if model is None:
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=f"{path.as_posix()}: agent definition has no `model:` field — s09 routing requires a tier [{tiers}].",
                    file=path, fix=f"Add a `model:` field naming a tier: {tiers}",
                ))
                continue
            if _tier_of(model) not in VALID_TIERS:
                reports.append(Report(
                    checker=self.name, severity="error",
                    message=(f"{path.as_posix()}: `model: {model}` names no valid routing tier (L138). "
                             f"Use a tier [{tiers}] — bare, or a claude-<tier>-<version> form."),
                    file=path, fix=f"Set `model:` to one of: {tiers}",
                ))
        return reports
