# React practices for component audits

Use this reference for React, state, composition, hydration and performance judgments. It supplements the criterion catalog; it does not add scoring units or authorize component fixes. Source retrieval: **2026-11-24**. Direct sources and local version provenance are indexed in [react-sources.json](react-sources.json). These are primary-source interpretations and project-specific probes, not copied marketplace-skill rules.

## Establish the supported version first

At retrieval, `packages/@liquidify/react/package.json` declares `react` and `react-dom` peers `^19.0.0`. Its lockfile and installed packages resolve both to **19.2.8**. The sibling site declares and installs **19.2.6**. These observations describe the inspected workspace, not every future audit target. Re-read the captured package, lockfile, installed runtime and type declarations; record exact React/React DOM versions, framework, build mode and compiler configuration in each receipt. A type package version alone does not prove runtime API availability.

Live react.dev currently documents **19.3**, with major-version archives rather than a separate manual for every minor. Do not apply a new minor's APIs to an older consumer or widen support silently. The library's `^19.0.0` peer range is broader than its development runtime; test the declared lower support boundary when relevant, or record that coverage as untested. Do not install anything into the original checkout. [Versions](https://react.dev/versions)

| API or behavior | Version-aware audit decision |
| --- | --- |
| `use(resource)` | React 19 supports conditional/loop calls to this specific React API. This exception does not permit conditional `useState`, `useEffect`, or custom Hook calls. |
| `ref` as a function-component prop; callback-ref cleanup | Available in React 19. Verify the actual forwarded node/handle and cleanup behavior. |
| `forwardRef`, `<Context.Provider>` | Existing supported use is not a correctness defect or an automatic migration requirement. React 19 also permits `<Context value={…}>`. |
| `useEffectEvent` | Introduced in 19.2. A direct dependency on it needs compatible declared support, not merely a local 19.2 installation. It is optional, not a required replacement for every latest-value ref. |
| Compiler memoization, newer APIs | Check the actual build and minimum version. Do not infer compiler activation from React's version or recommend a 19.3-only API for the captured 19.2 consumers. |

The release notes establish availability; current API references explain behavior. [React 19](https://react.dev/blog/2024/12/05/react-19), [React 19.2](https://react.dev/blog/2025/10/01/react-19-2), [forwardRef](https://react.dev/reference/react/forwardRef), [createContext](https://react.dev/reference/react/createContext)

## Evidence and classification

For a **confirmed correctness defect**, name the supported input or lifecycle transition, show the violated contract, and capture a minimal reproduction with expected/actual state, callbacks or errors. A directly demonstrated rule violation can use source and a reachable reproduction; do not invent a runtime result when it was not run. Lint diagnostics identify investigation targets and need version/configuration and source review. Missing lint tooling or an unexecuted reproduction is an evidence gap, not a passing check.

Use **recommendation** for a maintainability preference, optional reducer extraction, callback stabilization without a demonstrated consequence, or a measured optimization lacking an applicable failure budget. Recommendations do not fail criteria. Inline functions, object literals, class components, supported legacy APIs, effects, local mutation of newly created objects, and absence of memoization are not defects by themselves. Apply actual project style rules separately; do not invent React style violations.

Follow [reporting.md](reporting.md) for severity. Observed involuntary input/draft loss or unintended commit callbacks are high/blocking even when a speculative caller guard is imaginable. A synthetic failure proves its recorded environment; it does not establish native IME, network submission or persistent loss.

## Render purity and valid Hooks

**Map:** `react.purity`; profile scenario `react.render-purity`.

Inspect whether render or a Hook mutates caller-owned props/state, performs externally visible actions, or produces inconsistent output for the same inputs. Probe with frozen plain input data, repeated renders and two instances sharing an input object. Record changed caller data, duplicate work or divergent DOM. Mutating a fresh local accumulator before returning it is different from mutating a prop or shared module state. Check render-time reads/writes of refs, while preserving React's documented predictable initialization exception. [Purity](https://react.dev/reference/rules/components-and-hooks-must-be-pure), [useRef](https://react.dev/reference/react/useRef)

Trace Hook order through early returns, branches and callbacks. Toggle the controlling prop and capture a Hook-order/runtime error or a source-demonstrated invalid call path; include custom Hook implementations. Ordinary Hooks belong at the top level of components/custom Hooks. React 19's imported `use` may be conditional or in a loop, but still belongs inside a component/Hook and cannot be wrapped in `try/catch`. Resolve aliases before judging a call by its name. [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [use](https://react.dev/reference/react/use)

For `react.strictmode-replay` → `react.cleanup`, record whether StrictMode wraps the root and whether the build is development. Exercise mount, update and unmount with and without the development checks. Expected replay is not a production double-activation defect: demonstrate an unbalanced resource, mutated input or duplicate user-visible action. Do not “fix” the test by disabling StrictMode. [StrictMode](https://react.dev/reference/react/StrictMode)

## Effects, closure freshness, cleanup and races

**Map:** `react.cleanup`, with `react.purity` for render-side work; scenario `react.effect-cleanup`.

List each external resource and its lifecycle: listener, observer, timer, animation frame, async request, portal host, body lock or registration. Review reactive dependencies and cleanup symmetry. Change the relevant prop/callback while the resource is active, then invoke it: the result must correspond to the current supported state. Resolve async work B before older A; verify A cannot overwrite B when the contract requires latest-result ownership. Unmount while pending and record whether stale work still changes visible/global state or calls an obsolete owner. Capture resource counts before, during and after, not only absence of console warnings. [useEffect](https://react.dev/reference/react/useEffect)

Missing dependency text alone does not prove a stale closure if a correctly maintained latest-value mechanism is used. Conversely, suppressing lint does not establish safety. Recreating an effect can be inefficient without being incorrect; confirm duplicate subscriptions, lost state or an approved-budget breach before scoring failure. Deriving a value directly during render may simplify code, but “uses an effect for derivation” alone is advice.

On a supported 19.2+ path, `useEffectEvent` can read current values for nonreactive effect logic. It is not a way to hide reactive dependencies or a general event callback to pass to children. Follow its effect-only calling constraints and verify the installed lint/runtime support. Do not require it under the current `^19.0.0` minimum. [useEffectEvent](https://react.dev/reference/react/useEffectEvent)

## State ownership and reducers

**Map:** `api.state`, `react.identity`, `react.cleanup`; scenario `react.controlled-reconciliation` → `react.identity`.

Declare the owner for each value/open/selection state. Exercise uncontrolled initialization, ordinary edits, a controlled parent that accepts a request, a parent that keeps its value, and an external parent update. Assert DOM value, child state, emitted payload/count and committed parent value separately. A change request is not permission for the component to overwrite a controlled prop. Test reset semantics against the public contract; changing a default prop is not automatically a request to reset live uncontrolled state. [Sharing state](https://react.dev/learn/sharing-state-between-components)

For text input, preserve a supported controlled/uncontrolled mode and inspect caret/selection during updates. Use the component's actual callback signature, which may differ from native `onChange(event)`. Parent-owned formatting or delayed acceptance can explain a failing fixture; isolate that cause before assigning a library defect. A parent intentionally rejecting a request is a valid ownership probe, not a model of normal typing. [input](https://react.dev/reference/react-dom/components/input)

If a reducer is used, verify pure transitions, immutable previous state, meaningful action sequences and correct next-state results under replay. Test rapid updates and reset/close/reopen sequences for contradictory states. `useReducer` can clarify complex transitions, but an equivalent correct `useState` implementation should pass; no reducer migration quota applies. [useReducer](https://react.dev/reference/react/useReducer)

## Identity, keys and hydration IDs

**Map:** `react.identity`, `ssr.hydration`; scenario `react.identity-reconciliation`.

Give children local state, then insert, delete, reorder and rerender the target's data. Verify state/focus/selection stays with the intended item. Keys must represent stable sibling identity for the supported mutations; an array index is not automatically wrong for an immutable, nonreordered collection. A deliberate key change can legitimately reset state. Nested component definitions or unstable keys need a demonstrated remount/state-loss path. [Rendering lists](https://react.dev/learn/rendering-lists), [Preserving state](https://react.dev/learn/preserving-and-resetting-state)

Check relationships rather than snapshotting the literal `useId` format: IDs must be unique where required, connect the intended label/description, and agree between server and hydration. `useId` is not a list-key generator. Use matching server/client trees and matching `identifierPrefix` for a given root; test multiple roots if supported. Stable caller-provided IDs are valid; absence of `useId` is not itself a defect. [useId](https://react.dev/reference/react/useId), [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

## Refs, events and native attributes

**Map:** `api.callable`, `api.compatibility`, `behavior.activation`, `behavior.forms`, `react.cleanup`.

Test the exported ref contract with object refs and callback refs, including React 19 callbacks returning cleanup. Compose caller and internal refs, replace a callback while mounted, then unmount. Check the documented node/handle, balanced ownership and cleanup for each registration; allow development replay and valid detach/reattach. A changed callback identity is not a defect unless it breaks a guarantee or measured work. Supported `forwardRef` is not a failing finding. [Common DOM components](https://react.dev/reference/react-dom/components/common#ref-callback), [forwardRef](https://react.dev/reference/react/forwardRef)

For polymorphic/slot forms, log child, caller and internal handler order, callback counts, `defaultPrevented`, propagation and final native action. Use the declared cancellation policy: `preventDefault` and `stopPropagation` do different jobs, and React does not prescribe a library's slot merge order. Test declared native attributes on the actual native element, including `name`, `value`, `type`, `form`, relevant ARIA and disabled/read-only behavior. Do not forward library-only props indiscriminately. Attribute presence is insufficient proof of browser submission or validation. [React events](https://react.dev/reference/react-dom/components/common#react-event-object), [form](https://react.dev/reference/react-dom/components/form)

## Context, portals and framework boundaries

**Map:** `react.cleanup`, `behavior.lifecycle`, `localization.direction`, `ssr.server`, `ssr.hydration`, `ssr.consumers`.

Test the target under default, nearest nested and updated providers. Check duplicate package/context instances when the packed consumer fails to receive a provider value. A new provider object can cause work; it is not automatically a correctness defect. Both provider syntaxes remain legitimate for the supported React version. [useContext](https://react.dev/reference/react/useContext), [createContext](https://react.dev/reference/react/createContext)

A portal preserves the React ancestry used by context and synthetic event propagation while moving its physical DOM placement. Test those separately from computed CSS direction, native form ownership, focus containment and outside-click logic. Do not infer inherited DOM styling from successful React context delivery. Changing a portal container can legitimately recreate its children. Use [composition.md](composition.md) for reproducible nested, RTL and input scenarios. [createPortal](https://react.dev/reference/react-dom/createPortal)

Separate Node import/render, browser hydration and framework RSC integration. A `'use client'` boundary marks a module dependency boundary; it is not evidence that server prerendering is impossible or that all browser-global access is safe. Test the packed entry through the actual supported framework, with a client wrapper owning ordinary event callbacks. Inspect directive preservation and serialization only across a real server/client boundary, not between two client components. Use React's serialization rules, not a blanket “JSON only” or “all functions forbidden” rule. An interactive client component is not defective for being client-side. [use client](https://react.dev/reference/rsc/use-client)

Hydrate matching server output and capture recoverable errors, console output, IDs and a working interaction after hydration. A `renderToString` success is only server-render evidence. Investigate mismatches rather than suppressing them to obtain a pass. Browser-global access during import/render, lost directives or invalid boundary props require a concrete supported-consumer reproduction. [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

## Measured performance

**Map:** `performance.runtime`, `performance.bundle`, `performance.budget`.

Record workload, item count, interaction, warmup/repeats, device, browser, React/React DOM versions, compiler mode, bundler and build type. Use browser traces for user-visible work and React profiling for render/commit attribution. React's ordinary production build disables `<Profiler>` measurement; use the documented profiling build when needed and disclose its overhead. Keep development StrictMode render counts separate from production latency. Store raw samples, not only a favorable aggregate. [Profiler](https://react.dev/reference/react/Profiler)

Recommend `memo`, `useMemo`, `useCallback`, state relocation or virtualization only for a demonstrated workload, with before/after measurements and compatibility costs. Compiler-enabled and uncompiled consumers may differ. A custom memo comparator that ignores a changed callback can cause a correctness bug: rerender with new captured state, invoke the handler, and compare its payload. Memoization must not be required to make ordinary behavior correct. [memo](https://react.dev/reference/react/memo)

No approved budget means budget verification remains untested; it does not justify inventing a performance failure. A proven stale callback, blocked interaction or resource leak can still be a correctness finding without a timing threshold. Do not use source-file gzip as the consumer bundle measurement.
