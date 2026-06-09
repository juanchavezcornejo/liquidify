"""shadow_tokens_generated_fresh.py — gate on stale shadow-tokens codegen output.

Reads packages/@liquidify/tokens/src/raw/{ios,ipados,macos}/shadow.json
and emits one derived artefact (see scripts/codegen/shadow-tokens.mjs):

  * apps/playground/src/lab/generated/shadow-tokens.generated.css

The JSON stays the single source of truth. This checker shells the generator
in `--check` mode and fails if the output drifts.

Triggers whenever the JSON sources OR the generated output OR the generator
itself is staged — any of those can introduce drift.
"""

from pathlib import Path

from scripts.checks._base import Checker
from scripts.checks._codegen_checker import run_node_codegen_check
from scripts.lib.report import Report

_REPO_ROOT = Path(__file__).resolve().parent.parent.parent
GENERATOR = Path("scripts/codegen/shadow-tokens.mjs")

FILE_GLOBS = (
    "packages/@liquidify/tokens/src/raw/ios/shadow.json",
    "packages/@liquidify/tokens/src/raw/ipados/shadow.json",
    "packages/@liquidify/tokens/src/raw/macos/shadow.json",
    "apps/playground/src/lab/generated/shadow-tokens.generated.css",
    "scripts/codegen/shadow-tokens.mjs",
)


class ShadowTokensGeneratedFresh(Checker):
    name = "shadow_tokens_generated_fresh"
    file_globs = FILE_GLOBS
    stage = "pre-commit"

    def run(self, files: list[Path]) -> list[Report]:
        del files  # any staged input invalidates the full set
        return run_node_codegen_check(self.name, GENERATOR, _REPO_ROOT)
