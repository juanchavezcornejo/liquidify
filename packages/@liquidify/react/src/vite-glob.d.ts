// Ambient type for Vite's `import.meta.glob`, the build-time module-graph
// import that Vitest also provides at test time. We declare it locally rather
// than pulling in the whole `vite/client` ambient surface: this package's
// `tsconfig.json` deliberately restricts `types` to react + react-dom to keep
// unrelated globals (`process`, `import.meta.env`, CSS-module shims, …) out of
// component source, and `vite` is only a transitive dependency whose top-level
// resolution is not guaranteed under pnpm. This narrow augmentation adds only
// the one real API `src/entries/entries.test.ts` relies on.
interface ImportMeta {
  glob<T = unknown>(
    pattern: string | string[],
    options: { eager: true; import?: string; query?: string | Record<string, string> },
  ): Record<string, T>
  glob<T = unknown>(
    pattern: string | string[],
    options?: { eager?: false; import?: string; query?: string | Record<string, string> },
  ): Record<string, () => Promise<T>>
}
