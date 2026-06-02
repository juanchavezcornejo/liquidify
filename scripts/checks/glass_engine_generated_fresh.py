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

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._codegen_checker import run_node_codegen_check
from scripts.lib.report import Report

_REPO_ROOT = Path(__file__).resolve().parent.parent.parent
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
        return run_node_codegen_check(self.name, GENERATOR, _REPO_ROOT)
