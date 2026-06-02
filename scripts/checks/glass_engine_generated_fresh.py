"""glass_engine_generated_fresh.py — gate on stale LQ-425 codegen output.

The L1 SVG refraction filter cannot read CSS `var()` (SVG filter primitives
take numeric attrs only), so two derived artefacts mirror the canonical
platform token JSON:

  * packages/@liquidify/glass/src/layers/generated/engine-tokens.generated.ts
  * apps/playground/src/lab/generated/platform-tokens.generated.css

Both are emitted by `scripts/codegen/glass-engine.mjs` from
`packages/@liquidify/tokens/src/raw/{macos,ios,ipados}/glass-engine.json` so
the JSON stays the single source of truth. This checker shells the generator
in `--check` mode and fails if any output drifts.

Triggers whenever the JSON sources OR the generated outputs OR the generator
itself is staged — any of those can introduce drift.
"""

import shutil
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

GENERATOR = Path("scripts/codegen/glass-engine.mjs")

FILE_GLOBS = (
    "packages/@liquidify/tokens/src/raw/macos/glass-engine.json",
    "packages/@liquidify/tokens/src/raw/ios/glass-engine.json",
    "packages/@liquidify/tokens/src/raw/ipados/glass-engine.json",
    "packages/@liquidify/glass/src/layers/generated/engine-tokens.generated.ts",
    "apps/playground/src/lab/generated/platform-tokens.generated.css",
    "scripts/codegen/glass-engine.mjs",
)


class GlassEngineGeneratedFresh(Checker):
    name = "glass_engine_generated_fresh"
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
                    message="node not found on PATH; cannot verify generated glass engine tokens",
                    file=GENERATOR,
                    fix="install Node 22+ (CI uses actions/setup-node@v4)",
                )
            ]
        try:
            result = subprocess.run(
                [node, str(GENERATOR), "--check"],
                capture_output=True,
                text=True,
                check=False,
                timeout=30,
            )
        except subprocess.TimeoutExpired:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message="glass-engine codegen --check timed out after 30s",
                    file=GENERATOR,
                )
            ]
        if result.returncode == 0:
            return []
        message = (result.stderr or result.stdout or "glass-engine generated files are stale").strip()
        return [
            Report(
                checker=self.name,
                severity="error",
                message=message.splitlines()[0] if message else "glass-engine generated files are stale",
                file=GENERATOR,
                fix="run `node scripts/codegen/glass-engine.mjs` and commit the updated generated files",
            )
        ]
