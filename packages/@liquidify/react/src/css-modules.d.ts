// Ambient declaration for side-effect CSS imports (e.g. `import "../../styles.css"`).
// Each component pulls in its stylesheet for its side effect only — no bindings are
// read from it. TypeScript 7 errors (TS2882) on a side-effect import of a module it
// cannot resolve to a declaration; tsup's esbuild bundler drops these CSS imports at
// build time, and this ambient module keeps both `tsc --noEmit` (typecheck) and the
// declaration emit (tsconfig.build.json) resolving them to an empty module.
declare module "*.css"
