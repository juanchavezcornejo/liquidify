# Release runbook

Manual `pnpm publish` per package. No changesets, no semantic-release. The cost is occasional version drift; the win is fewer moving parts on a solo lib.

## Versioning

- Each `@liquidify/*` package owns its `version` field independently.
- Semver: bump `patch` for bugfixes, `minor` for additive API, `major` for breaking changes.
- Tags follow the pattern `<pkg>@<version>` (e.g. `react@0.1.0`). A separate root tag `v<version>` triggers the docs deploy workflow.

## Publishable packages

| Package             | `private` | Publish target |
| ------------------- | --------- | -------------- |
| `@liquidify/react`  | `false` (explicit) | npm public |
| `@liquidify/glass`  | unset → publishable | npm public — `react` depends on it (`workspace:*`) |
| `@liquidify/tokens` | unset → publishable | npm public — `react` depends on it (`workspace:*`) |
| `@liquidify/motion` | unset → publishable | npm public — `glass` depends on it (`workspace:*`) |

All four are publishable today: `react` carries an explicit `private: false`, the
other three carry no `private` field at all (npm publishes them by default). The
`publishable_artifact` gate (LQ-70B · B4) enforces the publish shape on every one
of them. Because `react` → `glass` → `motion` and `react` → `tokens` are
`workspace:*` links, the whole chain must publish together — `pnpm publish`/`pnpm
pack` rewrites each `workspace:*` to the concrete published version, so a consumer
`npm i @liquidify/react` resolves the rest from the public registry.

`apps/docs` and `apps/playground` are never published.

## Pre-flight checklist

Run from a clean working tree on `main`:

```sh
git switch main && git pull --ff-only
pnpm install --frozen-lockfile
pnpm run check --stage pre-push --strict
pnpm -w turbo run build
```

All four must succeed before bumping versions.

## Release steps

1. **Bump version** in the target package's `package.json`. One package per release.
2. **Update CHANGELOG.md** in the package directory (create if missing). Group by Added / Changed / Fixed / Removed. Reference `LQ-NNN` for traceability.
3. **Commit** with `chore(<pkg>): release <version> · LQ-NNN`.
4. **Tag**: `git tag <pkg>@<version>`. Push commit and tag: `git push --follow-tags`.
5. **Publish**: `pnpm --filter @liquidify/<pkg> publish --access public --no-git-checks`.
   - `--no-git-checks` because the tag already lives in git; pnpm's check is redundant after step 4.
6. **Verify on npm**: `npm view @liquidify/<pkg> version` should match. Install in a scratch project: `npm i @liquidify/<pkg>@<version>`.
7. **Docs deploy** triggers on the root `v<version>` tag if you also push one; otherwise run `Deploy docs + playground` workflow manually.

## Codemods (LQ-516)

Every breaking change ships a codemod so consumers migrate mechanically (the
trust half of semver `major`). Codemods are pure `(src) => src` transforms in
`scripts/codemods/codemods.mjs`, applied per file by the runner:

```sh
pnpm codemod <name> src/**/*.tsx          # dry run — lists files that would change
pnpm codemod <name> --write src/**/*.tsx  # apply in place
```

Add one per breaking change (registry entry + a `node --test` case in
`scripts/codemods/codemods.test.mjs`), and reference it in the package
CHANGELOG. Shipped: `glassroot-to-material` (`GlassRoot`→`Material`,
`material="interactive"`→`"frosted"`).

## Distribution readiness (LQ-516)

This milestone runs once the 7XX component catalog reaches breadth. Status of
the §20 exit criteria:

- **Per-component bundle budgets** — gated by `bundle_budget` (LQ-527). ✅
- **Exports map · `sideEffects` · types** — gated by `package_export_map` (LQ-520). ✅
- **Token contract · `<Theme>` · Tailwind preset** — shipped (LQ-526/533). ✅
- **Codemods + semver policy** — harness + runbook above. ✅
- **Real publish build** (tsup → dist, preserve `"use client"`, ship `.d.ts`) —
  wired. Every package's `build` runs `tsup` and (for react/glass) the
  `scripts/postbuild/add-use-client.mjs` directive-preserver; `exports` point at
  `./dist/*` and a `prepack: pnpm run build` hook (LQ-70B · B4) rebuilds before
  `pnpm pack`/`publish`, validated by `scripts/ci/pack-validate.mjs`. ✅
- **`npm publish` + live docs-site deploy** — release actions (see steps above),
  performed when the catalog is ready, not before. ⏳ release action.

## Rollback

If a published version is broken: `npm deprecate @liquidify/<pkg>@<version> "<reason>"`. Never `npm unpublish` past the 72h window — it breaks consumers. Cut a new patch version with the fix.

## Notes

- `pnpm publish` reads `publishConfig.access` if set; otherwise pass `--access public` explicitly for scoped packages.
- The `prepack` hook in each package (`prepack: pnpm run build`) builds before `pnpm pack` **and** `pnpm publish` — do not bypass with `--ignore-scripts`. (npm runs `prepack` ahead of both pack and publish, so it is broader than the older `prepublishOnly`.)
