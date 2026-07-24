"""exported_platform_token_identity.py — default token artifacts == iOS build.

LQ-audit P0.B1 (§5 P0.B1, §12). ADR-0014 accepts a single iOS baseline for
`@liquidify/tokens`; macOS/iPadOS raw sources stay archived on disk under
`src/raw/{macos,ipados}/` and must never be read by the build again.

Two enforcement vectors:

1. **Byte identity**: the default public artifacts
   (`build/web/variables.css`, `build/web/tokens.json`) must be
   byte-identical to the iOS build (`build/web/ios/variables.css`,
   `build/web/ios/tokens.json`). Missing artifacts are errors, not silent
   passes (P0.B3) — an interrupted or never-run build must not read as a
   green gate.

2. **Archived-dir reads**: changed non-test source files must not
   reference the archived raw source dirs (`src/raw/macos`,
   `src/raw/ipados`) — that would mean the build pipeline started reading
   them again. Test files legitimately mention these paths (e.g. to
   assert they're unread), so they're excluded from this scan.

3. **`PLATFORMS` array in build.mjs**: `style-dictionary.config.ts`
   builds its `source` glob as `src/raw/${platform}/**/*.json` —
   a runtime string interpolation, not a literal `raw/macos` /
   `raw/ipados` substring. Reverting `build.mjs`'s `PLATFORMS` array
   back to `['macos', 'ios', 'ipados']` therefore re-reads the archived
   dirs while emitting no literal string the (2) scan above can catch.
   This checker always re-reads the real `build.mjs` on disk (not just
   changed files) and rejects any `PLATFORMS` value other than exactly
   `['ios']`.
"""

import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

TOKENS_PKG = "packages/@liquidify/tokens"
BUILD_WEB = f"{TOKENS_PKG}/build/web"
BUILD_SCRIPT = f"{TOKENS_PKG}/build.mjs"

ARCHIVED_DIR_RE = re.compile(r"(?:^|[\s`'\"(\[])(?:src/)?raw/(macos|ipados)(?:/|['\"`\s)\]]|$)")

TEST_FILE_RE = re.compile(r"(\.test\.[tj]sx?|test_[^/]*\.py|_test\.py)$")

# Matches `const PLATFORMS = /** @type {const} */ (['ios']);` (comment/cast
# optional) so we can extract the quoted platform literals regardless of
# the JSDoc `as const` cast style used around it.
PLATFORMS_DECL_RE = re.compile(r"PLATFORMS\s*=[^;]*?\[([^\]]*)\]")
PLATFORM_LITERAL_RE = re.compile(r"['\"]([a-zA-Z]+)['\"]")


def _is_test_file(path: Path) -> bool:
    return bool(TEST_FILE_RE.search(path.as_posix()))


class ExportedPlatformTokenIdentity(Checker):
    name = "exported_platform_token_identity"
    file_globs = (f"{TOKENS_PKG}/**",)
    stage = "pre-commit"
    default_severity = "error"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        reports.extend(self._check_byte_identity())
        reports.extend(self._check_archived_dir_reads(files))
        reports.extend(self._check_build_platforms())
        return reports

    def _check_byte_identity(self) -> list[Report]:
        reports: list[Report] = []

        default_css = Path(f"{BUILD_WEB}/variables.css")
        ios_css = Path(f"{BUILD_WEB}/ios/variables.css")
        # variables.css is the artifact this gate primarily protects — always
        # required, even when neither side exists yet (P0.B3: a never-run
        # build must fail loudly, not read as a no-op green).
        reports.extend(self._compare_pair(default_css, ios_css, "variables.css", require_existence=True))

        default_json = Path(f"{BUILD_WEB}/tokens.json")
        ios_json = Path(f"{BUILD_WEB}/ios/tokens.json")
        # tokens.json is checked opportunistically: if neither side exists
        # the build simply hasn't produced it yet, which the variables.css
        # check above already surfaces.
        reports.extend(self._compare_pair(default_json, ios_json, "tokens.json", require_existence=False))

        return reports

    def _compare_pair(
        self, default_path: Path, ios_path: Path, label: str, *, require_existence: bool
    ) -> list[Report]:
        default_exists = default_path.exists()
        ios_exists = ios_path.exists()

        if not default_exists and not ios_exists:
            if not require_existence:
                return []
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"neither {default_path} nor {ios_path} exist — "
                        f"the tokens build has not run. Run "
                        "`pnpm --filter @liquidify/tokens build`."
                    ),
                    file=default_path,
                    fix="pnpm --filter @liquidify/tokens build",
                )
            ]

        if not default_exists:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"{default_path} is missing (default {label} artifact absent).",
                    file=default_path,
                    fix="pnpm --filter @liquidify/tokens build",
                )
            ]

        if not ios_exists:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=f"{ios_path} is missing (iOS baseline {label} artifact absent).",
                    file=ios_path,
                    fix="pnpm --filter @liquidify/tokens build",
                )
            ]

        default_text = default_path.read_text()
        ios_text = ios_path.read_text()
        if default_text != ios_text:
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"default {label} ({default_path}) is not byte-identical to "
                        f"the iOS baseline ({ios_path}) — ADR-0014 requires the "
                        "default public artifacts to be the iOS build."
                    ),
                    file=default_path,
                    fix="pnpm --filter @liquidify/tokens build",
                )
            ]

        return []

    def _check_build_platforms(self) -> list[Report]:
        """`build.mjs`'s `PLATFORMS` array drives `src/raw/${platform}/**`
        interpolation in `style-dictionary.config.ts` — a runtime string
        build, not a literal `raw/macos`/`raw/ipados` substring that the
        archived-dir scan below can catch. Always re-read the real file on
        disk (independent of the changed-files set) and reject anything
        other than exactly `['ios']`.
        """
        build_script = Path(BUILD_SCRIPT)
        if not build_script.exists():
            return []

        try:
            text = build_script.read_text()
        except (UnicodeDecodeError, OSError):
            return []

        match = PLATFORMS_DECL_RE.search(text)
        if match is None:
            # No `PLATFORMS` declaration to check (e.g. a synthetic fixture
            # exercising only the archived-dir literal scan) — nothing to
            # flag here; the archived-dir scan above still catches literal
            # `raw/macos` / `raw/ipados` references.
            return []

        platforms = PLATFORM_LITERAL_RE.findall(match.group(1))
        if platforms != ["ios"]:
            line = text.count("\n", 0, match.start()) + 1
            return [
                Report(
                    checker=self.name,
                    severity="error",
                    message=(
                        f"{build_script} declares PLATFORMS = {platforms!r} — "
                        "ADR-0014 requires exactly ['ios']. Any other platform "
                        "re-reads the archived src/raw/{macos,ipados} dirs via "
                        "style-dictionary.config.ts's `src/raw/${platform}/**` "
                        "interpolation, which the literal archived-dir scan "
                        "below cannot detect."
                    ),
                    file=build_script,
                    line=line,
                    fix="const PLATFORMS = /** @type {const} */ (['ios']);",
                )
            ]

        return []

    def _check_archived_dir_reads(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        for f in files:
            if _is_test_file(f):
                continue
            if not f.exists():
                continue
            try:
                text = f.read_text()
            except (UnicodeDecodeError, OSError):
                continue

            for match in ARCHIVED_DIR_RE.finditer(text):
                platform = match.group(1)
                line = text.count("\n", 0, match.start()) + 1
                reports.append(
                    Report(
                        checker=self.name,
                        severity="error",
                        message=(
                            f"{f} references the archived '{platform}' raw token "
                            "source dir — ADR-0014 requires the build to never "
                            "read src/raw/macos or src/raw/ipados again."
                        ),
                        file=f,
                        line=line,
                        fix=(
                            "the tokens build reads only src/raw/ios. Remove the "
                            "reference to the archived platform directory."
                        ),
                    )
                )

        return reports
