/**
 * commitlint config — the ecosystem-standard expression of this repo's commit
 * convention. The AUTHORITATIVE enforcer is scripts/checks/conventional_commit.py
 * (the commit-msg gate, run locally by the hook and in the CI `commit-lint` job);
 * this config mirrors it so contributors/tools that run commitlint get the same
 * verdict. The `commitlint_mirror` checker (scripts/checks/commitlint_mirror.py)
 * fails if the two ever drift — keep the constants below in sync with that file.
 *
 * Run: `pnpm commitlint --edit <path>` or `echo "<msg>" | pnpm commitlint`.
 */

// Mirror of conventional_commit.py ALLOWED_TYPES.
const ALLOWED_TYPES = ["feat", "fix", "refactor", "perf", "docs", "test", "build", "ci", "chore", "style", "revert"]

// Mirror of conventional_commit.py NEEDS_LQ + LQ_SUFFIX_RE: feat/fix/refactor
// must carry a ` · LQ-NNN` backlink (plain ≥3-digit ticket, or a 2-digit +
// uppercase-letter triage bucket like LQ-70B).
const NEEDS_LQ = new Set(["feat", "fix", "refactor"])
const LQ_SUFFIX = / · LQ-(?:\d{3,}|\d{2}[A-Z])$/

export default {
  plugins: [
    {
      rules: {
        "summary-max-length": ({ header }, _, limit) => {
          const description = header.slice(header.indexOf(": ") + 2)
          const summary = description.replace(LQ_SUFFIX, "")
          if (!summary.trim()) return [false, "commit summary is empty"]
          return [Array.from(summary).length <= limit, `summary must be at most ${limit} characters`]
        },
        "lq-backlink": ({ type, header }) => {
          if (type && NEEDS_LQ.has(type) && !LQ_SUFFIX.test(header)) {
            return [
              false,
              `type "${type}" requires a " · LQ-NNN" backlink on the subject (e.g. ${type}(scope): summary · LQ-401)`,
            ]
          }
          return [true, ""]
        },
      },
    },
  ],
  rules: {
    "type-empty": [2, "never"],
    "type-case": [2, "always", "lower-case"],
    "type-enum": [2, "always", ALLOWED_TYPES],
    "scope-case": [2, "always", "kebab-case"],
    "subject-empty": [2, "never"],
    "header-max-length": [2, "always", 100],
    "summary-max-length": [2, "always", 72],
    "lq-backlink": [2, "always"],
  },
}
