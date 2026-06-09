# ADR-0010: WebGL coverage carve-out

**Status:** Accepted

## Context

ADR-0002 sets the `@liquidify/glass` coverage floor at **100% line / 90% branch**.
The L4 cinematic layer introduces raw WebGL — `getContext("webgl")`, shader
compilation, `gl.drawArrays`, uniform plumbing. Those calls:

- cannot run under jsdom/vitest (no GL context), and
- are inherently imperative glue, not logic — unit-testing them means mocking the
  entire GL API surface, which tests the mock, not the engine (see
  `test-driven-development/testing-anti-patterns`).

A naive L4 implementation would either crater the line floor or drown the suite
in GL mocks that prove nothing.

## Decision

### 1. Logic is extracted to pure, fully-covered modules

Everything decidable without a GL context is pure and unit-tested to the full
floor:

- `layers/l4/shaders.ts` — `buildVertexShader()` and
  `buildRefractionFragmentShader(opts)` return GLSL **strings**. Tested by
  asserting the emitted source contains the uniforms/exponents derived from
  options. No GPU needed.
- `layers/l4/fallback.ts` — a pure decision function: given capabilities + tier,
  decide render L4 vs. fall back to L1–L3. Tested exhaustively.

### 2. Raw GL calls sit behind `/* v8 ignore */` and are covered by Playwright

`layers/l4/L4Canvas.tsx` isolates the imperative GL calls (context acquisition,
program link, draw) inside `/* v8 ignore start */ … /* v8 ignore stop */`
regions. **Every line that touches a real `WebGLRenderingContext` must live in an
ignored region**, or the 100% line floor fails. The component's testable seams —
SSR null-return, non-cinematic null-return, `data-l4-ready` stamping — are unit
tested with an injected mock context; the actual paint is verified by the
`panels-matrix` Playwright e2e in both `visual` and `visual-webkit`.

### 3. The carve-out is bounded

The ignore regions are the **only** sanctioned coverage exclusion in the glass
package. Any logic that can be made pure must be — the carve-out covers GL API
calls exclusively, never branching or computation that jsdom can run.

## Consequences

**Easier:**

- The 100% line floor stays meaningful; GL glue does not dilute it.
- Shader correctness is unit-testable as string assertions; GPU paint is e2e.

**Harder / to watch:**

- A contributor could hide real logic inside an ignore region. Review must keep
  ignored regions limited to GL API calls.
- E2e is the only proof the shader actually paints; the `data-l4-ready` stamp
  guards against capturing a blank canvas.

## Supersedes

None. Extends ADR-0002 (coverage floors) and ADR-0004 (glass engine styling).
