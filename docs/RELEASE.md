# Release runbook

Release the five public packages together. The monorepo, playground and website stay private on npm. Prepare locally, verify the candidate on GitHub, then publish and deploy under separate authorization. The [CI workflow](../.github/workflows/ci.yml) runs checks only.

| Publish order | Package | What to verify |
| --- | --- | --- |
| 1 | [Tokens](../packages/@liquidify/tokens/CHANGELOG.md) | CSS variables, JSON and Tailwind preset |
| 2 | [Motion](../packages/@liquidify/motion/CHANGELOG.md) | Spring functions, optional React entry and morph stylesheet |
| 3 | [Glass](../packages/@liquidify/glass/CHANGELOG.md) | Exact Tokens and Motion versions |
| 4 | [React](../packages/@liquidify/react/CHANGELOG.md) | Exact Glass, Motion and Tokens versions, React 19 peers and styles |
| 5 | [MCP](../packages/@liquidify/mcp/CHANGELOG.md) | Executable, builder skill, documentation and fingerprints of all four runtime packages |

## A. Prepare locally

Use clean release checkouts of `liquidify` and `liquidify-page` side by side. Use Node.js 22 and pnpm 9.15.9. Record the tool versions, starting commits and lockfile hashes. Never run a registry write during preparation. Even [staging a new name on npm](https://docs.npmjs.com/staged-publishing/) creates a public package.

### Version and build

1. Review [pending Changesets](../.changeset/README.md). The highest tier determines one version for all five library manifests. Use patch for fixes, minor for additions and major for incompatible changes, including before 1.0.
2. Run `node .github/ci/prepare-version.mjs` in each checkout. Review the preview. Run `node .github/ci/prepare-version.mjs --apply` once to update manifests and consume the notes. The private website version is independent. Update all five changelogs and draft the GitHub release notes.
3. In the library, run `pnpm install --frozen-lockfile` and `pnpm build`. Review any invalidated [template evidence](component-documentation/templates.md) and regenerate affected outputs from source. Run `pnpm docs:release --all` and `pnpm docs:check:exports --all --require-ready`.
4. In the website, run `pnpm sync:vendor`, refresh the local file dependencies, then run `pnpm sync` and `pnpm sync:social`. Review any lockfile changes and verify a frozen install. Follow [AI integration acceptance](AI-INTEGRATION.md) to export the website documentation into the library, rebuild MCP, refresh the site's MCP copy and check it with `pnpm check:mcp-docs`.
5. Commit the reviewed library candidate locally, rebuild it from the locked sources and resync the website against that commit. Check the playground receipt and confirm that the exported MCP documentation still matches. Run `pnpm typecheck`, `pnpm test`, `pnpm run check --stage pre-push --strict`, `pnpm check:ai` and `pnpm check:ai:audit` in the library. Review both repositories' [dependency audits](../MAINTENANCE.md#triage).

### Freeze the archives

From the clean library candidate, use a fresh evidence directory outside both repositories. Stop on any failure. Preserve the directory and both final commit IDs with the release record.

```sh
set -eu
evidence=$(mktemp -d)
website=$(cd ../liquidify-page && pwd)
printf 'Evidence directory: %s\n' "$evidence"
unset LQ_CI_PACKS
node scripts/ci/pack-validate.mjs "$evidence/packs"
export LQ_CI_PACKS="$evidence/packs"
(cd "$evidence" && shasum -a 256 packs/*.tgz > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
```

Inspect the archive file lists, manifests, exports, type declarations, client directives, styles, READMEs, licenses and notices. Exclude private files. Confirm that pnpm resolved every internal `workspace:*` dependency to the release version. Compare the packaged builds with the website's vendored files and repeat the build in a clean checkout to check reproducibility.

### Verify the website and consumers

In the website, run `pnpm check`, `pnpm check:docs-research`, `pnpm check:social` and `pnpm build`. Follow its `RELEASE-DOCUMENTATION.md`. Run `pnpm snapshot:release 0.1.0 --dry-run` before creating the append-only snapshot with `pnpm snapshot:release 0.1.0`. Review the manifest, translated articles, examples and assets together. Commit locally, rebuild and test the latest and numbered URLs in English, Spanish, French, Portuguese, Simplified Chinese and Japanese.

Return to the library in the same shell. The 0.1.0 starter and AI validators expect this exact archive layout. Install the Playwright browsers and make npm, pnpm, Yarn and Bun available first.

```sh
node scripts/ci/pack-validate.mjs
node scripts/ci/packed-starters.mjs "$evidence" "$evidence/starters"
pnpm check:ai:packed
pnpm check:ai:release --preflight "$evidence" "$website"
```

Check Vite and Next.js production builds, SSR, hydration, keyboard interaction, reduced motion and browser fallbacks. Record real device and assistive technology results separately from emulation. Complete the [20 Codex scenarios](AI-INTEGRATION.md) and run the final evidence validator against both clean commits. Preflight only verifies inputs. A changed commit, archive or documentation revision requires fresh matching evidence.

## B. Verify the release commits

After authorization to push, dispatch [full CI](../.github/ci/README.md) for both exact commits and record run IDs, checks and the preview deployment. Investigate skipped, canceled or failed checks. Confirm production deployment stays on hold until launch.

Verify the npm registry, signed-in maintainer, two-factor authentication, permission to create packages in `@liquidify`, and write access for each existing name. Record current versions and tags. Stop on ambiguous access or an existing target version.

For [provenance](https://docs.npmjs.com/generating-provenance-statements/), build and test the release archives on a supported hosted runner from the public library repository. Match their hashes against the approved local set. Investigate any difference and repeat affected checks before approving a new set. Never upload local builds and attest that CI built them.

- Prefer [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) with a reviewed, protected GitHub Actions workflow. Match repository, workflow filename and environment exactly. Grant the release job `id-token: write` and explicitly enable the intended publishing action. Check npm's current CLI and Node requirements and the first-use deadline.
- For a new package without trusted publisher settings, confirm the first-publish method and scope permissions with the maintainer. If needed, use a [temporary granular credential](https://docs.npmjs.com/using-private-packages-in-a-ci-cd-workflow/) limited to the required scope and protected release job. Revoke it after bootstrap and configure trusted publishing. Keep credentials out of logs and artifacts.

## C. Publish and verify

Only the release maintainer may authorize publication. Use [npm publish](https://docs.npmjs.com/cli/v11/commands/npm-publish/) on **one verified tarball at a time**, in the order above. Pass the archive path, public access and the intended tag. For the first stable release use `latest`. Require provenance in the hosted job. Publishing a workspace directory would rebuild the package and invalidate the checksums.

Before each upload, verify `SHA256SUMS` and run `npm publish "$archive" --dry-run --access public --tag latest` with the selected absolute archive path. After each upload, save the response and compare the registry integrity with the digest of that exact file.

```sh
printf 'sha512-%s\n' "$(openssl dgst -sha512 -binary "$archive" | openssl base64 -A)"
npm view "$package@$version" version dist.integrity dist.attestations --json
npm dist-tag ls "$package"
```

Verify public access, provenance, package pages and clean installs from npm. Exercise the README examples and MCP connection again. Tag the library commit with the package tags (for example, `react@0.1.0`) and `v0.1.0`. Publish the reviewed GitHub release notes. Promote the matching website deployment separately and verify localized navigation, documentation, examples, donations, glass settings, indexing and MCP endpoints.

**If publication stops halfway**, preserve successful receipts. Resume only missing packages after confirming all existing hashes and version relationships. For a broken release, follow [recovery and hotfix procedures](../MAINTENANCE.md#recover-a-package). Never reuse a published version or move a tag to an unusable predecessor. Preserve released snapshots.

## Codemods

Ship a tested migration for every breaking change. Register it in [codemods.mjs](../scripts/codemods/codemods.mjs), add a test in [codemods.test.mjs](../scripts/codemods/codemods.test.mjs) and link the migration from the package changelog. Preview changes before writing.

```sh
pnpm codemod glassroot-to-material src/App.tsx
pnpm codemod glassroot-to-material --write src/App.tsx
```
