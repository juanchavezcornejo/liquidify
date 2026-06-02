# @liquidify/react

React components rendering Apple's Liquid Glass material with SwiftUI-grade fidelity.

## Browser support

| Engine  | Minimum |
| ------- | ------- |
| Safari  | 17      |
| iOS     | 17      |
| Chrome  | 120     |
| Edge    | 120     |
| Firefox | 120     |

Floor driven by `backdrop-filter`, container queries, and CSS nesting. Canonical list in root `package.json#browserslist`.

## Development

- `pnpm install`
- `pnpm run setup` — install git hooks
- `pnpm run check --stage pre-commit` — fast checks
- `pnpm run check --stage pre-push` — full verification

See `CLAUDE.md` for the per-component pipeline and `docs/adr/` for architectural decisions.
