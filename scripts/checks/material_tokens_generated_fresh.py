"""material_tokens_generated_fresh.py — gate on stale material-tokens codegen output.

Reads packages/@liquidify/tokens/src/raw/{ios,ipados,macos}/material.json
and emits three derived artefacts (see scripts/codegen/material-tokens.mjs):

  * packages/@liquidify/glass/src/layers/generated/material-tokens.generated.ts
  * packages/@liquidify/glass/src/layers/generated/material-tokens.generated.css
  * apps/playground/src/lab/generated/material-tokens.generated.css

The JSON stays the single source of truth. This checker shells the generator
in `--check` mode and fails if any output drifts.

Triggers whenever the JSON sources OR the generated outputs OR the generator
itself is staged — any of those can introduce drift.
"""

import shutil
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

GENERATOR = Path("scripts/codegen/material-tokens.mjs")

FILE_GLOBS = (
    "packages/@liquidify/tokens/src/raw/ios/material.json",
    "packages/@liquidify/tokens/src/raw/ipados/material.json",
    "packages/@liquidify/tokens/src/raw/macos/material.json",
    "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.ts",
    "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.css",
    "apps/playground/src/lab/generated/material-tokens.generated.css",
    "scripts/codegen/material-tokens.mjs",
)


class MaterialTokensGeneratedFresh(Checker):
    name = "material_tokens_generated_fresh"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        del files  # any staged input invalidates the full set
        node = shutil.which("node")
        if node is None:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message="node not found on PATH; cannot verify generated material tokens",
                    file=GENERATOR,
                    fix="install Node 22+ (CI uses actions/setup-node@v4)",
                )
            ]
        try:
            # Use absolute path to generator; run from repo root so it can find material.json sources
            generator_path = GENERATOR.resolve()
            repo_root = generator_path.parent.parent.parent
            result = subprocess.run(
                [node, str(generator_path), "--check"],
                capture_output=True,
                text=True,
                check=False,
                timeout=30,
                cwd=str(repo_root),
            )
        except subprocess.TimeoutExpired:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message="material-tokens codegen --check timed out after 30s",
                    file=GENERATOR,
                )
            ]
        if result.returncode == 0:
            return []
        message = (result.stderr or result.stdout or "material-tokens generated files are stale").strip()
        return [
            Report(
                checker=self.name,
                severity="error",
                message=message.splitlines()[0] if message else "material-tokens generated files are stale",
                file=GENERATOR,
                fix="run `node scripts/codegen/material-tokens.mjs` and commit the updated generated files",
            )
        ]
