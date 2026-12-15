# Impact-based CI rollout

Both repositories start in shadow mode. Each summary reports a build ID, the projected selection and the jobs that actually run. Read [the Changeset guide](../../.changeset/README.md) before preparing a PR. Release intent is advisory during this rollout.

1. Keep the repository variable `LQ993_SCOPED` unset while comparing projections with full results. Test draft, ready, superseding commit, patch, minor, major, editorial, shared runtime, lockfile and malformed declaration cases. Run `node --test .github/ci/*.test.mjs` from each checkout.
2. After approval for hosted verification and protection changes, require **Liquidify CI** in the library and **Website CI** on the site. Confirm a failing job prevents merging and a corrected rerun succeeds. Exercise cancellation and unexpected skips. Retire individual required job names only once the replacement is enforced. If GitHub cannot enforce the checks, keep shadow mode.
3. Only then set `LQ993_SCOPED=true` on the verified repository. Drafts receive the baseline until ready. The selector expands coverage when intent or paths are unclear. Main pushes qualify for scoped verification only when the first parent matches the previous main SHA and the result tree matches the second parent. Squashes, rebases, direct pushes and additional merge edits get full verification. Unset the variable to restore full selection on subsequent runs.
4. For a paired consumer change, verify the library and its synced website together. Before publication, dispatch the full workflow in both repositories on refs pinned to the intended candidates. Compare each run's SHA with the candidate, record both build IDs and the successful site snapshot dry run, and repeat for any changed candidate. These workflows do not publish or change branch settings.

## Compare runs

[Hosted benchmark results](./hosted-benchmarks.md)

For the same change class, record the repository, base and head SHAs, event, tier, run ID, attempt, cache state, selected jobs, billed minutes from GitHub, time from submission to the stable result and retry count. Separate PRs from main pushes. Include failed attempts. Compare equivalent patch and minor changes with full runs. Report job duration separately from billed usage.

## Cache experiment

After a frozen install, run `node .github/ci/cache-benchmark.mjs` locally. It uses a temporary loopback HTTP service and random local token. A Node 22 run of the tokens build took 2357 ms cold, 303 ms warm and 1848 ms after changing a declared environment input. In a disposable checkout, the Turbo dry-run hash also changed after separate edits to the lockfile and Node version file.

Leave remote caching disabled until a hosted comparison includes network and setup costs. If adopted, allow writes only from trusted jobs. Coverage and test results must always come from the current run.
