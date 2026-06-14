#!/usr/bin/env python3
"""cleanup_score.py — deterministic rubric for the "first version ever" cleanup.

Scores the repo 0–100 across five dimensions (history, enforcement, coverage
honesty, cruft, polish) and emits a machine-readable ``gaps[]`` list that the
``/loop`` execution workflow feeds straight into its fix fan-out.

    .venv/bin/python scripts/tools/cleanup_score.py            # human summary
    .venv/bin/python scripts/tools/cleanup_score.py --json     # machine output
    .venv/bin/python scripts/tools/cleanup_score.py --check-gates   # also run gates

Design notes:
  * Pure-deterministic. No agent calls, no randomness — same tree, same score,
    so the loop can compare ticks for stability / until-dry.
  * Never crashes on a missing file or absent tool; an unmeasurable slice
    degrades to an advisory gap rather than a hard zero, so the loop always
    terminates.
  * Dangling-reference dimensions reuse the AdrRefsExist / BibleRefsExist
    checkers verbatim, so the scorer and the pre-commit hooks agree.

Run it under the repo's virtualenv (``.venv/bin/python``) so the per-checker
pytest probes can import pytest.
"""

import argparse
import json
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(REPO_ROOT))

from scripts.checks.adr_refs_exist import (  # noqa: E402
    AdrRefsExist,
    existing_adr_numbers,
)
from scripts.checks.bible_refs_exist import (  # noqa: E402
    BibleRefsExist,
    existing_section_numbers,
)

# Checkers introduced by the cleanup workstreams (WS5/WS6/WS7). The scorer
# treats each as "done" only when it is present, unit-tested, green and wired.
ENFORCEMENT_CHECKERS = (
    "shared_props_base",
    "token_category",
    "hook_import_path",
    "glass_root_stamp",
)

PACKAGES = ("glass", "motion", "react", "tokens")

# Supersession / era residue. "amendment" (the process term, §22) is allowed;
# only the supersession verbs and era markers are residue.
RESIDUE_RE = re.compile(
    r"era-one|era[\s-]two|superseded|\bamended\b|\bamends\b|\bv1\b|\bv2\b",
    re.IGNORECASE,
)
RESIDUE_EXT = (".md", ".ts", ".tsx", ".css")
RESIDUE_BUDGET = 20  # hits at/above which the residue slice scores 0


@dataclass
class Gap:
    dim: str
    id: str
    detail: str
    fix_hint: str
    severity: str = "error"  # error | info (info = advisory, doesn't block)


@dataclass
class Dimension:
    name: str
    score: float
    max: float
    gaps: list[Gap] = field(default_factory=list)


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def _run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd, cwd=REPO_ROOT, capture_output=True, text=True, check=False
    )


def _tracked_files(*exts: str) -> list[Path]:
    out = _run(["git", "ls-files"])
    files: list[Path] = []
    for rel in out.stdout.splitlines():
        if exts and not rel.endswith(exts):
            continue
        files.append(REPO_ROOT / rel)
    return files


def _is_tracked(rel: str) -> bool:
    return bool(_run(["git", "ls-files", "--", rel]).stdout.strip())


def _read(path: Path) -> str:
    try:
        return path.read_text(errors="replace")
    except OSError:
        return ""


def _pytest_green(test_rel: str) -> bool:
    if not (REPO_ROOT / test_rel).exists():
        return False
    return _run([sys.executable, "-m", "pytest", test_rel, "-q"]).returncode == 0


def _checker_registered(name: str) -> bool:
    try:
        __import__(f"scripts.checks.{name}")
    except Exception:
        return False
    from scripts.checks._base import REGISTRY

    return name in REGISTRY


# --------------------------------------------------------------------------- #
# D1 — History (25)
# --------------------------------------------------------------------------- #
def score_history() -> Dimension:
    gaps: list[Gap] = []

    # residue (15) — docs/** + packages/*/src/**
    hits: list[tuple[str, int, str]] = []
    for path in _tracked_files(*RESIDUE_EXT):
        rel = path.relative_to(REPO_ROOT).as_posix()
        if not (rel.startswith("docs/") or ("/src/" in rel and rel.startswith("packages/"))):
            continue
        text = _read(path)
        for m in RESIDUE_RE.finditer(text):
            line = text.count("\n", 0, m.start()) + 1
            hits.append((rel, line, m.group(0)))
    residue_pts = round(15 * (1 - min(1.0, len(hits) / RESIDUE_BUDGET)), 2)
    for rel, line, tok in hits[:25]:
        gaps.append(Gap("D1", f"residue:{rel}:{line}", f'"{tok}" history residue at {rel}:{line}',
                        "Rewrite to present-tense truth; drop the era/supersession marker"))
    if len(hits) > 25:
        gaps.append(Gap("D1", "residue:more", f"+{len(hits) - 25} more residue hits", "Clear remaining residue"))

    # ADR contiguity (3) + dangling ADR refs (2)
    adr_nums = sorted(int(n) for n in existing_adr_numbers())
    contiguous = adr_nums == list(range(1, len(adr_nums) + 1)) if adr_nums else False
    adr_contig_pts = 3 if contiguous else 0
    if not contiguous and adr_nums:
        expected = set(range(1, max(adr_nums) + 1))
        missing = sorted(expected - set(adr_nums))
        gaps.append(Gap("D1", "adr:gaps", f"ADR numbering not contiguous; gaps at {missing}",
                        "Renumber docs/adr/* contiguous from 0001"))

    adr_doc_files = _tracked_files(".md", ".ts", ".tsx") + [REPO_ROOT / p for p in _scriptcheck_files()]
    dangling_adr = AdrRefsExist(changed_files=[], stage="pre-commit").run(
        [p for p in adr_doc_files if AdrRefsExist().matches(p.relative_to(REPO_ROOT))]
    )
    adr_ref_pts = 2 if not dangling_adr else 0
    for r in dangling_adr[:15]:
        gaps.append(Gap("D1", f"adr-dangling:{r.file}:{r.line}", r.message,
                        r.fix or "Resolve the dangling ADR reference"))

    # bible §NN refs (3) + index lists existing sections (2)
    section_files = _tracked_files(".md", ".ts", ".tsx")
    dangling_sec = BibleRefsExist(changed_files=[], stage="pre-commit").run(
        [p for p in section_files if BibleRefsExist().matches(p.relative_to(REPO_ROOT))]
    )
    sec_ref_pts = 3 if not dangling_sec else 0
    for r in dangling_sec[:15]:
        gaps.append(Gap("D1", f"sec-dangling:{r.file}:{r.line}", r.message,
                        r.fix or "Resolve the dangling section reference"))

    index_pts, index_gaps = _score_index_consistency()
    gaps.extend(index_gaps)

    total = residue_pts + adr_contig_pts + adr_ref_pts + sec_ref_pts + index_pts
    return Dimension("D1 History", round(total, 2), 25, gaps)


def _scriptcheck_files() -> list[str]:
    return [
        rel for rel in _run(["git", "ls-files", "scripts/checks"]).stdout.splitlines()
        if rel.endswith(".py")
    ]


def _score_index_consistency() -> tuple[float, list[Gap]]:
    gaps: list[Gap] = []
    index = REPO_ROOT / "docs" / "index.md"
    if not index.exists():
        return 0, [Gap("D1", "index:missing", "docs/index.md missing", "Restore the bible index")]
    listed = set(re.findall(r"s(\d{2})-", _read(index)))
    on_disk = existing_section_numbers()
    missing = on_disk - listed
    extra = listed - on_disk
    if missing:
        gaps.append(Gap("D1", "index:missing-entries", f"index.md omits sections {sorted(missing)}",
                        "Add the missing section links to docs/index.md"))
    if extra:
        gaps.append(Gap("D1", "index:stale-entries", f"index.md links non-existent sections {sorted(extra)}",
                        "Remove stale section links from docs/index.md"))
    return (2 if not missing and not extra else 0), gaps


# --------------------------------------------------------------------------- #
# D2 — Enforcement (25)
# --------------------------------------------------------------------------- #
def score_enforcement() -> Dimension:
    gaps: list[Gap] = []
    total = 0.0
    for name in ENFORCEMENT_CHECKERS:
        present = (REPO_ROOT / f"scripts/checks/{name}.py").exists()
        tested = (REPO_ROOT / f"scripts/test_{name}.py").exists()
        green = tested and _pytest_green(f"scripts/test_{name}.py")
        registered = present and _checker_registered(name)
        pts = (2 if (present and registered) else 0) + (1 if tested else 0) + (2 if green else 0)
        total += pts
        if pts < 5:
            gaps.append(Gap("D2", f"checker:{name}",
                            f"checker {name}: present={present} tested={tested} green={green} ({pts}/5)",
                            f"Build scripts/checks/{name}.py + scripts/test_{name}.py (test-first), wire + green"))

    # Button extends the shared props base (5)
    base_file_exists = bool(_run(["git", "grep", "-l", "LiquidComponentProps",
                                   "--", "packages/@liquidify/react/src"]).stdout.strip())
    button = REPO_ROOT / "packages/@liquidify/react/src/components/button/button.tsx"
    button_extends = "LiquidComponentProps" in _read(button)
    base_pts = 5 if (base_file_exists and button_extends) else 0
    total += base_pts
    if base_pts < 5:
        gaps.append(Gap("D2", "shared-props:button",
                        f"LiquidComponentProps defined={base_file_exists}, Button extends={button_extends}",
                        "Define LiquidComponentProps base and make ButtonProps extend it"))

    return Dimension("D2 Enforcement", round(total, 2), 25, gaps)


# --------------------------------------------------------------------------- #
# D3 — Coverage honesty (15)
# --------------------------------------------------------------------------- #
def score_coverage() -> Dimension:
    gaps: list[Gap] = []

    # 100% line held (5)
    summaries = [
        (pkg, REPO_ROOT / f"packages/@liquidify/{pkg}/coverage/coverage-summary.json")
        for pkg in PACKAGES
    ]
    present = [(pkg, p) for pkg, p in summaries if p.exists()]
    if not present:
        line_pts = 0.0
        gaps.append(Gap("D3", "coverage:none", "no coverage-summary.json found",
                        "Run `pnpm -w test` with coverage to generate summaries", severity="info"))
    else:
        at100 = 0
        for pkg, p in present:
            try:
                pct = json.loads(_read(p))["total"]["lines"]["pct"]
            except Exception:
                pct = -1
            if pct >= 100:
                at100 += 1
            else:
                gaps.append(Gap("D3", f"coverage:line:{pkg}", f"{pkg} line coverage {pct}% < 100%",
                                "Cover the line or add a reasoned /* v8 ignore -- … */"))
        line_pts = round(5 * at100 / len(present), 2)

    # v8-ignore reasons (5): checker (2) + every ignore carries a reason (3)
    ig_checker = 2 if (_checker_registered("coverage_ignore_reason")
                       and _pytest_green("scripts/test_coverage_ignore_reason.py")) else 0
    if ig_checker < 2:
        gaps.append(Gap("D3", "checker:coverage_ignore_reason",
                        "coverage_ignore_reason checker absent or red",
                        "Build scripts/checks/coverage_ignore_reason.py (test-first), wire + green"))
    bare = _bare_v8_ignores()
    ig_reason = 3 if not bare else 0
    for rel, line in bare[:15]:
        gaps.append(Gap("D3", f"v8ignore:{rel}:{line}", f"bare /* v8 ignore */ at {rel}:{line}",
                        "Append `-- <reason>` to the ignore comment"))

    # placeholder removed (5)
    hello_gone = not (REPO_ROOT / "packages/@liquidify/react/src/hello.test.ts").exists()
    react_index = _read(REPO_ROOT / "packages/@liquidify/react/src/index.ts")
    stub_gone = "_react" not in react_index
    placeholder_pts = (2.5 if hello_gone else 0) + (2.5 if stub_gone else 0)
    if not hello_gone:
        gaps.append(Gap("D3", "stub:hello", "hello.test.ts placeholder still present", "Delete hello.test.ts"))
    if not stub_gone:
        gaps.append(Gap("D3", "stub:_react", "_react placeholder still in index.ts",
                        "Remove the _react placeholder export from index.ts"))

    total = line_pts + ig_checker + ig_reason + placeholder_pts
    return Dimension("D3 Coverage honesty", round(total, 2), 15, gaps)


def _bare_v8_ignores() -> list[tuple[str, int]]:
    bare: list[tuple[str, int]] = []
    pat = re.compile(r"(?:v8|c8|istanbul)\s+ignore")
    reason = re.compile(r"--\s*\S")
    for path in _tracked_files(".ts", ".tsx"):
        rel = path.relative_to(REPO_ROOT).as_posix()
        if "/src/" not in rel or not rel.startswith("packages/"):
            continue
        for i, ln in enumerate(_read(path).splitlines(), start=1):
            if pat.search(ln) and not reason.search(ln):
                bare.append((rel, i))
    return bare


# --------------------------------------------------------------------------- #
# D4 — Cruft (15)
# --------------------------------------------------------------------------- #
def score_cruft() -> Dimension:
    gaps: list[Gap] = []

    # docs/html untracked + gitignored (5)
    html_tracked = _run(["git", "ls-files", "docs/html"]).stdout.strip()
    gitignore = _read(REPO_ROOT / ".gitignore")
    html_ignored = "docs/html" in gitignore
    html_pts = (3 if not html_tracked else 0) + (2 if html_ignored else 0)
    if html_tracked:
        gaps.append(Gap("D4", "html:tracked", f"docs/html still tracked ({len(html_tracked.splitlines())} files)",
                        "git rm -r --cached docs/html"))
    if not html_ignored:
        gaps.append(Gap("D4", "html:gitignore", "docs/html not in .gitignore", "Add docs/html/ to .gitignore"))

    # opus-audit relocated/removed (3)
    audit_gone = not _is_tracked("docs/prompts/opus-audit.md")
    audit_pts = 3 if audit_gone else 0
    if not audit_gone:
        gaps.append(Gap("D4", "opus-audit", "docs/prompts/opus-audit.md still tracked",
                        "Relocate to .claude/agents/ or delete"))

    # dead exports (7) — graceful if tooling absent
    dead_pts, dead_gaps = _score_dead_exports()
    gaps.extend(dead_gaps)

    total = html_pts + audit_pts + dead_pts
    return Dimension("D4 Cruft", round(total, 2), 15, gaps)


def _score_dead_exports() -> tuple[float, list[Gap]]:
    # Prefer knip, then ts-prune, both only if already installed (no network).
    for tool, cmd in (("knip", ["pnpm", "exec", "knip", "--no-progress"]),
                      ("ts-prune", ["pnpm", "exec", "ts-prune"])):
        if not (REPO_ROOT / "node_modules" / ".bin" / tool).exists():
            continue
        res = _run(cmd)
        findings = [l for l in res.stdout.splitlines() if l.strip()]
        if not findings or res.returncode == 0:
            return 7, []
        return round(max(0, 7 - len(findings)), 2), [
            Gap("D4", "dead-export", f"{tool}: {len(findings)} unused export(s)",
                "Remove the dead export or wire it into the public surface")
        ]
    return 7, [Gap("D4", "dead-export:no-tool",
                   "neither knip nor ts-prune installed; dead-export slice unmeasured",
                   "Install knip to measure dead exports", severity="info")]


# --------------------------------------------------------------------------- #
# D5 — Professional polish (20)
# --------------------------------------------------------------------------- #
def score_polish() -> Dimension:
    gaps: list[Gap] = []

    # READMEs (8) — root + 3 packages, each: exists + h1 + a fenced code block
    readmes = [
        ("root", REPO_ROOT / "README.md"),
        ("tokens", REPO_ROOT / "packages/@liquidify/tokens/README.md"),
        ("glass", REPO_ROOT / "packages/@liquidify/glass/README.md"),
        ("react", REPO_ROOT / "packages/@liquidify/react/README.md"),
    ]
    readme_pts = 0.0
    for label, p in readmes:
        text = _read(p)
        ok = bool(text) and text.lstrip().startswith("#") and "```" in text
        readme_pts += 2 if ok else 0
        if not ok:
            gaps.append(Gap("D5", f"readme:{label}", f"{label} README missing h1 or usage example",
                            "Add an h1 + install/usage code block"))

    # TSDoc clean on the package index files (6)
    index_paths = [
        f"packages/@liquidify/{pkg}/src/index.ts" for pkg in PACKAGES
        if (REPO_ROOT / f"packages/@liquidify/{pkg}/src/index.ts").exists()
    ]
    tsdoc_pts, tsdoc_gaps = _score_tsdoc(index_paths)
    gaps.extend(tsdoc_gaps)

    # css_namespaced checker present + green (6)
    css_pts = 6 if (_checker_registered("css_namespaced")
                    and _pytest_green("scripts/test_css_namespaced.py")) else 0
    if css_pts < 6:
        gaps.append(Gap("D5", "checker:css_namespaced",
                        "css_namespaced checker absent or red",
                        "Build scripts/checks/css_namespaced.py (test-first), wire + green"))

    total = readme_pts + tsdoc_pts + css_pts
    return Dimension("D5 Polish", round(total, 2), 20, gaps)


def _score_tsdoc(index_paths: list[str]) -> tuple[float, list[Gap]]:
    if not index_paths:
        return 0, [Gap("D5", "tsdoc:no-index", "no package index.ts files found",
                       "Restore package public entry points", severity="info")]
    res = _run([sys.executable, "scripts/check.py", "--stage", "pre-commit",
                "--no-build", "--json", "--paths", *index_paths])
    try:
        findings = json.loads(res.stdout)["findings"]
    except Exception:
        return 0, [Gap("D5", "tsdoc:unmeasured", "could not run tsdoc checkers on index files",
                       "Investigate check.py output", severity="info")]
    tsdoc = [f for f in findings if f["checker"] in ("tsdoc_presence", "tsdoc_syntax")
             and f["severity"] == "error"]
    if not tsdoc:
        return 6, []
    return 0, [Gap("D5", f"tsdoc:{f['file']}:{f['line']}", f"[{f['checker']}] {f['message']}",
                   "Add/repair TSDoc on the export") for f in tsdoc[:15]]


# --------------------------------------------------------------------------- #
# gates (optional, heavy)
# --------------------------------------------------------------------------- #
def run_gates() -> dict:
    typecheck = _run(["pnpm", "-w", "typecheck"]).returncode == 0
    tests = _run(["pnpm", "-w", "test"]).returncode == 0
    pre_commit = _run([sys.executable, "scripts/check.py", "--stage", "pre-commit", "--json"])
    try:
        pc_pass = json.loads(pre_commit.stdout).get("passed", False)
    except Exception:
        pc_pass = False
    return {
        "typecheck": typecheck,
        "tests": tests,
        "pre_commit": pc_pass,
        "allGreen": typecheck and tests and pc_pass,
    }


# --------------------------------------------------------------------------- #
# main
# --------------------------------------------------------------------------- #
def score(check_gates: bool = False) -> dict:
    # Anchor the reused checkers' lookup dirs to the repo root so the scorer is
    # independent of the process CWD.
    import scripts.checks.adr_refs_exist as _adr
    import scripts.checks.bible_refs_exist as _bible

    _adr.ADR_DIR = REPO_ROOT / "docs" / "adr"
    _bible.DOCS_DIR = REPO_ROOT / "docs"

    dims = [
        score_history(),
        score_enforcement(),
        score_coverage(),
        score_cruft(),
        score_polish(),
    ]
    raw = round(sum(d.score for d in dims), 2)
    gates = run_gates() if check_gates else None
    # A red hard-gate caps the composite at 50 (DoD rule).
    composite = min(raw, 50.0) if (gates and not gates["allGreen"]) else raw
    all_gaps = [g for d in dims for g in d.gaps]
    return {
        "score": composite,
        "raw_score": raw,
        "max": 100,
        "gates": gates,
        "dimensions": {
            d.name: {"score": d.score, "max": d.max,
                     "gaps": [vars(g) for g in d.gaps]}
            for d in dims
        },
        "gaps": [vars(g) for g in all_gaps],
        "passed": composite >= 95 and (gates is None or gates["allGreen"]),
    }


def _print_human(result: dict) -> None:
    print(f"\ncleanup score: {result['score']}/100  (raw {result['raw_score']})")
    if result["gates"] is not None:
        g = result["gates"]
        print(f"gates: typecheck={g['typecheck']} tests={g['tests']} "
              f"pre-commit={g['pre_commit']}  allGreen={g['allGreen']}")
    print("-" * 60)
    for name, d in result["dimensions"].items():
        print(f"  {name:<22} {d['score']:>6}/{d['max']:<3}  ({len(d['gaps'])} gaps)")
    errors = [g for g in result["gaps"] if g["severity"] == "error"]
    info = [g for g in result["gaps"] if g["severity"] == "info"]
    if errors:
        print(f"\ntop gaps ({len(errors)} blocking):")
        for g in errors[:20]:
            print(f"  [{g['dim']}] {g['detail']}\n        → {g['fix_hint']}")
        if len(errors) > 20:
            print(f"  … +{len(errors) - 20} more")
    if info:
        print(f"\nadvisory ({len(info)}): " + "; ".join(g["id"] for g in info))
    print(f"\nPASSED={result['passed']}\n")


def main() -> None:
    ap = argparse.ArgumentParser(description="Cleanup rubric scorer")
    ap.add_argument("--json", action="store_true", help="machine-readable output")
    ap.add_argument("--check-gates", action="store_true",
                    help="also run typecheck + tests + pre-commit (heavy)")
    args = ap.parse_args()
    result = score(check_gates=args.check_gates)
    if args.json:
        print(json.dumps(result))
    else:
        _print_human(result)
    # Exit non-zero only when gates were checked and are red, so the loop can
    # branch on the process result without a heavy run by default.
    sys.exit(0 if (result["gates"] is None or result["gates"]["allGreen"]) else 1)


if __name__ == "__main__":
    main()
