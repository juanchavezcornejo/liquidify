import json
import subprocess

from scripts.checks._base import Checker
from scripts.lib.git import repo_root
from scripts.lib.report import CheckReport


class TSDocSyntax(Checker):
    name = "tsdoc_syntax"
    stages = ["pre-commit"]
    file_globs = ["packages/*/src/*.ts", "packages/*/src/*.tsx"]

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        ts_files = [f for f in self._changed_files if f.suffix in (".ts", ".tsx")]

        if not ts_files:
            return report

        abs_paths = []
        for f in ts_files:
            r = (repo_root() / f).resolve()
            if r.exists():
                abs_paths.append(r)

        if not abs_paths:
            return report

        stdin_input = "\n".join(str(p) for p in abs_paths)

        try:
            result = subprocess.run(
                ["pnpm", "exec", "tsx", "scripts/checks/_tsdoc_parse.ts", "--errors-only"],
                input=stdin_input,
                capture_output=True,
                text=True,
                cwd=repo_root(),
            )
        except FileNotFoundError as e:
            report.add(
                self.name,
                f"Failed to invoke _tsdoc_parse.ts: {e} — run 'pnpm install'",
                severity="error",
            )
            return report

        if result.returncode != 0 and not result.stdout.strip():
            err = result.stderr.strip() or "unknown error"
            report.add(
                self.name,
                f"_tsdoc_parse.ts exited with code {result.returncode}: {err}",
                severity="error",
            )
            return report

        for line in result.stdout.strip().splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                parsed = json.loads(line)
            except json.JSONDecodeError:
                report.add(
                    self.name,
                    f"Invalid JSON from _tsdoc_parse.ts: {line[:200]}",
                    severity="error",
                )
                continue

            file_path = parsed.get("file", "")
            blocks = parsed.get("blocks", [])

            for block in blocks:
                syntax_errors = block.get("syntaxErrors", [])
                symbol = block.get("symbol", "")
                block_line = block.get("line", 0)

                for err in syntax_errors:
                    err_line = err.get("line", block_line)
                    err_message = err.get("message", "unknown TSDoc error")
                    display = f"{symbol}:" if symbol else ""
                    report.add(
                        self.name,
                        f"{display}{err_message}",
                        file=file_path,
                        line=err_line,
                        severity="error",
                    )

        return report
