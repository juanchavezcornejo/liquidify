# Packed runtime and glass benchmark

Build from a fresh checkout with the repository's locked dependencies. Each artifact directory should be new. The optional third argument to the build command accepts an existing directory of pnpm-packed tokens, motion, glass and React archives named `liquidify-<name>-0.0.0.tgz`.

```sh
pnpm install --frozen-lockfile
pnpm exec turbo run build --filter=@liquidify/react...
node scripts/perf/runtime/build.mjs /tmp/liquidify-artifacts
node scripts/perf/runtime/run.mjs /tmp/liquidify-artifacts /tmp/liquidify-results
PERF_PHASE=background node scripts/perf/runtime/run.mjs /tmp/liquidify-artifacts /tmp/liquidify-results
node scripts/perf/runtime/summarize.mjs /tmp/liquidify-results
```

The build extracts four distribution archives into an isolated fixture and resolves third-party modules from the locked workspace installation. Esbuild records its module graph and artifact hashes. React 19's shipping and profiling builds use the same JSX and CSS. Browser sessions are serialized. The headed visibility check requires a graphical desktop and a second tab that actually hides the scene.

The control and glass cases each mount the same 64-cell grid, Material provider, Button and scrolling, shifting gradient. The glass case adds 64 high-volatility GlassPrimitives. The active stress pass animates 64 extra private filters through the shared scheduler and verifies their removal. The other cases update and scroll a 200-item List and open and Escape-dismiss Dialog. Each timed context warms twice. Each production batch reports 12 complete cycles, with two batches by default. `PERF_REPS` and `PERF_BATCHES` override counts for a smoke run.

- `mount`, `update` and `unmount` measure synchronous root API work in milliseconds. Asynchronous effects can occur later.
- `inputDelay` is the dispatch delay at a capturing click listener. `observedInteraction` is the p95 of maximum Event Timing duration per observed interaction ID. Events below the browser's minimum 16 ms threshold can be absent. This local scenario cannot supply field INP.
- `frame` reports intervals between animation callbacks during scripted scrolling. It measures scheduling and a changing backdrop. It cannot isolate GPU execution time.
- `render` is the Profiler subtree actualDuration. `commit` uses the profiling renderer's Scheduler Commit start and end timestamps. The recorded Chrome trace includes the corresponding React instrumentation.
- Lifecycle diagnostics compare a cold page, an unmounted native React root or body portal, one warmed library cycle and repeated teardown with forced GC. CDP counts browser event listeners, detects detached DOM trees and records heap use. Wrapped observer and timer APIs additionally identify unmatched registrations. A document-scoped observer installed by Playwright carries its own constructor stack.
- Standard headless Chrome can keep both tabs visible. Accept background evidence only when the target actually reports hidden. The headed check also observes the active offscreen warp before and after the background interval and verifies foreground interaction.

Trace files are gzipped Chrome trace JSON. Capture environment, batch-level raw samples, artifact SHA-256 digests and complete results are written alongside the traces. Keep CPU-intensive builds and other browser benchmarks out of matched timing runs.
