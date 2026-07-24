# Consumer fixtures (`consumer_fixture_matrix`, `consumer_bundle_budget`)

`vite-template/` and `next-template/` are **templates**, not runnable apps —
they're missing `vendor/*.tgz` (the packed `@liquidify/*` tarballs) and
`node_modules/`. The `consumer_fixture_matrix` and `consumer_bundle_budget`
checkers (`scripts/checks/consumer_fixture_matrix.py`,
`scripts/checks/consumer_bundle_budget.py`, both pre-push) copy each template
into a scratch temp directory per package-manager flavor (npm, pnpm), drop in
the tarballs produced by `pnpm pack` (shared with `publint_pack`/`attw_pack`
via `scripts/checks/_pack.py`), install, and build for real.

Do not run `npm install` / `pnpm install` directly inside these directories —
there is nothing to resolve `@liquidify/react`'s `file:./vendor/*.tgz`
dependencies against. Run the checkers instead:

```sh
python3 scripts/check.py --stage pre-push
# or, to iterate on just these two (slow — real installs + builds):
python3 -m scripts.checks.consumer_fixture_matrix
python3 -m scripts.checks.consumer_bundle_budget
```

Each template renders one control (`Button`) and one overlay
(`Alert`), imported via their per-component subpath entries plus the
aggregate `@liquidify/react/styles.css`, and asserts:

- the fixture **builds** (`vite build` / `next build`) against the packed
  tarballs — not the workspace source;
- the built output's CSS actually carries the `.lq-button` / `.lq-alert`
  selectors the rendered markup references (`consumer_fixture_matrix`);
- real minified+gzipped per-entry sizes stay under budget
  (`consumer_bundle_budget`).
