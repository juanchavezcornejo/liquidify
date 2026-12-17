import re
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

_LINT_HEADER_RE = re.compile(
    r"^(?P<file>.+?):(?P<line>\d+):(?P<col>\d+)\s+(?P<category>lint/\S+|assist/\S+|suppressions/\S+|parse|internalError/\S+)"
)

_FORMAT_HEADER_RE = re.compile(
    r"^(?P<file>.+?)\s+format\s+"
)


# Non-source changes (specs, evidence images, Python checks) are handled by
# other gates. Biome's own configuration remains the authority for included
# source files; an eligible source unexpectedly processing zero files is an error.
_SOURCE_SUFFIXES = frozenset({
    ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts",
    ".json", ".jsonc", ".css", ".html", ".htm", ".graphql", ".gql",
    ".vue", ".svelte", ".astro",
})


class BiomeFormatLint(Checker):
    name = "biome_format_lint"
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        # The orchestrator already selected the changeset (staged, CI, or
        # explicit --paths). Re-selecting --staged here silently drops unstaged
        # and untracked source. Never fall back to a whole-project invocation.
        # Generated snapshots and receipts have their own canonical serialization.
        paths = sorted({
            path.resolve()
            for path in files
            if path.is_file()
            and path.suffix in _SOURCE_SUFFIXES
            and not path.match("packages/@liquidify/*/api-snapshot.json")
            and not path.match("packages/@liquidify/mcp/documentation.json")
            and not path.match("docs/components/*/documentation/template.json")
            and not path.match("docs/components/*/documentation/template-assets/*.receipt.json")
        })
        if not paths:
            return []
        cmd = [
            "pnpm", "biome", "check", "--error-on-warnings",
            "--colors=off", "--max-diagnostics=none", *(str(path) for path in paths),
        ]
        reports: list[Report] = []

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, cwd=Path.cwd())
        except FileNotFoundError:
            return [Report(
                checker=self.name,
                severity="error",
                message="Biome check failed: 'pnpm' not found — run 'pnpm install'",
            )]

        combined = f"{result.stdout}\n{result.stderr}"

        if "No files were processed" in combined:
            return [Report(
                checker=self.name,
                severity="error",
                message="Biome processed none of the supplied source files; check its include configuration",
            )]

        if result.returncode == 0:
            return reports

        found_violation = False
        for line_text in combined.splitlines():
            lint_match = _LINT_HEADER_RE.match(line_text)
            if lint_match:
                reports.append(Report(
                    checker=self.name,
                    message=f"Biome {lint_match.group('category')} violation",
                    file=Path(lint_match.group("file")),
                    line=int(lint_match.group("line")),
                    severity="error",
                ))
                found_violation = True
                continue

            format_match = _FORMAT_HEADER_RE.match(line_text)
            if format_match:
                reports.append(Report(
                    checker=self.name,
                    message="Biome format violation",
                    file=Path(format_match.group("file")),
                    line=0,
                    severity="error",
                ))
                found_violation = True

        if not found_violation:
            reports.append(Report(
                checker=self.name,
                severity="error",
                message=f"Biome check failed:\n{combined.strip()}",
            ))

        return reports
