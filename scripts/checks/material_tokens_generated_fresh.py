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

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._codegen_checker import run_node_codegen_check
from scripts.lib.report import Report

_REPO_ROOT = Path(__file__).resolve().parent.parent.parent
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
        return run_node_codegen_check(self.name, GENERATOR, _REPO_ROOT)
