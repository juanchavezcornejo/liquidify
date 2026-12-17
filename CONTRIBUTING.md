# Contributing

For a suspected vulnerability, follow [private reporting instructions](SECURITY.md) before sharing details. For other changes, search [existing issues](https://github.com/juanchavezcornejo/liquidify/issues). Discuss large changes first.

## Prepare a change

Fork the library and create a focused branch from main. Run these commands in a regular clone with Node 22 and pnpm 9.15.9.

```sh
pnpm install --frozen-lockfile
pnpm run setup
pnpm build
pnpm typecheck
```

Reproduce the issue first. Add a regression test and run it in the affected package. For example, run `pnpm --filter @liquidify/react exec vitest run src/components/toggle/toggle.test.tsx` for Toggle. Check keyboard, pointer and focus behavior in the browser for interaction changes. For documentation exports, run `pnpm docs:check:api --all` and `pnpm docs:check:exports --all`.

## Request review

Open a focused pull request against main. Explain the user impact, link the issue and list checks, results and remaining gaps. Include redacted screenshots for visible changes. Credit third-party work and include the source, license and required notices. Add a [Changeset](.changeset/README.md) for the affected packages or explain why the change has no release impact.

## Conduct and moderation

Critique the work and give specific, respectful feedback. Harassment, discrimination, threats and publishing private information are unacceptable. Report concerns privately to [Juan Chavez Cornejo](mailto:juanchavezcornejodev@gmail.com) with links and context. The maintainer can remove content, close a discussion or restrict participation. Share sensitive details only with the people handling the report.
