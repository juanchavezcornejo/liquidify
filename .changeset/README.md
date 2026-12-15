# Declare release impact

Add a new `.changeset/<short-slug>.md` to each PR targeting main. Use one line per affected public package, or use `@liquidify/page` in the website repository. Choose patch for fixes, minor for additions and major for breaking changes, including before 1.0.

```md
---
"@liquidify/react": patch
---

Correct the focus order when closing the dialog.
```

For work without release impact, leave the header empty and explain why.

```md
---
---

Only the CI workflow changed. Published packages are unchanged.
```

Use plain package names or quote them as shown. Use lowercase tiers and a single summary after the header. CI reads this subset of Changesets Markdown directly. It takes the highest declared tier across the new files. Missing, malformed or mismatched declarations produce warnings and request full coverage when ready. Changes to shared inputs can increase coverage independently.

## Prepare a release

On a clean release branch run `node .github/ci/prepare-version.mjs` to preview the coordinated bump across the five public manifests or the private site manifest. Run again with `--apply` to update versions and consume the pending files. Review the diff before committing. Empty declarations alone produce no version bump. CI checks the consumed files against the base versions and runs full verification. The command does not publish anything.

For paired releases, sync the exact candidate library packages into the site and run `pnpm snapshot:release <library-version> --dry-run` there. The site app's own version does not determine the library snapshot. Record successful full manual runs at both candidate SHAs before publishing.
