# Maintaining Liquidify

Juan Chavez Cornejo triages reports, reviews contributions, coordinates releases and decides when a fix is safe to announce. Keep security reports and private correspondence out of public issues, build logs and screenshots. Follow [SECURITY.md](SECURITY.md).

## Triage

1. Record the affected version or commit, environment, expected result, minimal reproduction and user impact. Remove sensitive data and merge duplicate reports. If someone posts a secret, restrict exposure and arrange revocation immediately. Move security discussion to the private channel.
2. Prioritize active exposure, data loss and inaccessible core flows. Pause affected releases. For routine reports, identify the responsible package or site route and ask for missing evidence. Tell the reporter what was reproduced and what remains unknown.
3. For dependency alerts, run `pnpm audit --prod --json` and `pnpm audit --json` in each repository. Save the date, lockfile hash, exit status, advisory link and affected paths privately. Use `pnpm why <package>` to trace each path. Check the shipped tarball, bundled demos, server and build tools separately. Record affected inputs, reachability, mitigation, owner and when to retest. Revisit at every release and on new alerts. A successful advisory workflow is insufficient.
4. Fix the smallest affected surface and add a regression test. Review transitive changes and rerun the audits, package builds, consumer tests and relevant website checks on the release commits. Escalate unresolved exposure before distribution. Coordinate disclosure with the reporter after users have a safe upgrade path.

## Recover a package

Only the authorized release maintainer performs registry changes. Stop publication, preserve logs and record the last known good package set, all tags, affected users, exact tarballs and deployment IDs. Confirm the registry, identity and scope. Review each package separately, including dependent version ranges and lockfiles.

```sh
npm whoami
npm config get registry
npm dist-tag ls "$package"
npm view "$package@$bad" version dist.integrity deprecated --json
npm view "$package@$good" version dist.integrity --json
```

Compare both integrity values to the release receipts. If the affected tag still points to the bad version and the previous set is safe, restore that tag. Deprecate only confirmed affected versions and give precise upgrade guidance. Review the commands and values before execution.

```sh
npm dist-tag add "$package@$good" "$tag"
npm deprecate "$package@$bad" "$guidance"
npm dist-tag ls "$package"
npm view "$package@$bad" deprecated dist.integrity --json
```

If there is no safe predecessor, skip the tag move. Advise consumers to pause installation or disable the affected feature until a fix is available. Tag changes do not repair lockfiles or exclude a version from every semver range. Give users exact safe versions and instructions to refresh and verify their dependency tree. Never overwrite or reuse a published version.

## Restore service and ship the correction

- For the website, record the affected production URL, deployment ID, configuration and release snapshot. Coordinate the deployment freeze with the maintainer. In the Vercel project, select an eligible healthy production deployment and confirm rollback. Check environment settings and any external dependencies for compatibility. Verify the production alias, homepage, localized docs, static assets, version selector, MCP and discovery endpoints. If no compatible target exists, prepare a corrected deployment.
- Prepare a new patch from the supported baseline with a Changeset, reproducer and regression test. Verify matching package metadata, packed installations, checksums, provenance and full CI on both release commits. For partial publication, compare existing registry receipts first. Resume only missing packages if their inputs match. If they differ, prepare new versions.
- After approval, release the correction through the regular workflow, verify registry tags and clean consumer installs, update deprecation guidance and publish a new documentation snapshot. Preserve old snapshots. Promote the validated site, verify routing and confirm that automatic production deployment is restored as intended.
- Record the timeline, decisions, residual risk and follow-up tests. Share the affected versions, workaround and fixed versions without private reporter information. Confirm the outcome with the reporter before closing where possible.

See [npm distribution tags](https://docs.npmjs.com/cli/v11/commands/npm-dist-tag/), [npm deprecation](https://docs.npmjs.com/cli/v11/commands/npm-deprecate/) and [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback).
