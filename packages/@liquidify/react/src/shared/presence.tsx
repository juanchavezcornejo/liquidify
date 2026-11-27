"use client"

/**
 * Presence — the ONE internal exit-animation/presence primitive of the
 * `@liquidify/react` package (audit 2026-07 §6.2).
 *
 * DisclosureGroup adopts this shared machine to retain the same content node
 * through enter, exit, and interrupted reopen. Overlay and Popup still own
 * their presentation-specific exit lifecycles; this comment does not imply
 * those consumers have migrated or that their earlier bugs remain present.
 *
 *   unmounted → entering → mounted → exiting → unmounted
 *
 * Public surface is exactly two things: the {@link PresenceProps.present}
 * prop (in) and a `data-state` attribute (out) stamped on the single element
 * child. No wrapper element is rendered — the child itself lands in the DOM
 * with its own props and ref preserved.
 *
 * Further adoption is not a mechanical import swap. Two things each migration
 * must reconcile:
 *
 * 1. **`data-state` vocabulary.** Presence stamps `"entering"`, `"mounted"`,
 *    and `"exiting"`. DisclosureGroup's content CSS already uses these states;
 *    consumers still using `"open"` / `"closed"` must align their own animation
 *    selectors as part of any future migration.
 * 2. **Layered animations settle early.** `entering → mounted` (and
 *    `exiting → unmounted`) advance on the FIRST `animationend` targeting the
 *    presented node. A consumer running two simultaneous animations on that
 *    node (e.g. a slide + a fade as separate entries in `animation`) settles
 *    on whichever ends first — the exit unmounts mid-animation. Before
 *    migrating a consumer whose panel layers animations (Overlay is the known
 *    candidate), either collapse them into one `@keyframes`, move the extra
 *    animation onto a descendant (descendant ends never advance the machine),
 *    or extend Presence to track animation names Radix-style.
 *
 * @remarks
 * - **Node preservation.** Every transition is derived *during render* (the
 *   React-sanctioned adjust-state-on-prop-change pattern), never in an
 *   effect, so flipping `present` off moves the SAME committed node to
 *   `data-state="exiting"` in the same commit — no unmount-then-remount and
 *   no painted null frame. This also makes the machine safe under StrictMode
 *   double-invocation and aborted concurrent renders: a discarded render
 *   simply discards the pending adjustment.
 * - **Animation protocol.** `entering → mounted` and `exiting → unmounted`
 *   advance on an `animationend` whose target IS the presented node —
 *   bubbled descendant animations never advance the machine. Consumers drive
 *   the enter/exit keyframes from `data-state` in CSS; an exiting node with
 *   no exit animation would never fire `animationend`, so every consumer's
 *   `data-state="exiting"` selector must carry keyframes.
 * - **Hydration.** Initially present server content and its first hydration
 *   render both start mounted. Switching to the client snapshot does not start
 *   an enter animation; later present changes use the current motion preference.
 *   Ordinary client-only mounts retain their entering state when motion permits.
 * - **Reduced motion.** Under `prefers-reduced-motion: reduce` — or where
 *   `matchMedia` is absent entirely (SSR, legacy jsdom) — no animation is
 *   awaited: mount lands directly as `"mounted"` and unmount is immediate.
 * - **Interruptions.** Re-presenting mid-exit re-enters on the same node; the
 *   abandoned exit's `animationend` then belongs to the (re)enter and settles
 *   the node as `"mounted"`. Closing mid-enter exits on the same node.
 * - **External kills.** An `animationcancel` on the node (React has no
 *   synthetic event for it — a native listener is attached via the merged
 *   ref) advances the machine ONLY when the canceled animation is still one
 *   of the node's computed `animation-name`s: that is an external kill (e.g.
 *   an ancestor going `display: none` mid-exit) whose `animationend` will
 *   never arrive — without it the node strands at `data-state="exiting"`
 *   forever. A cancel whose name is no longer specified is just the browser
 *   replacing the animation on a state flip (enter ↔ exit swap) and must not
 *   advance anything.
 * - Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 *   `component_files` convention does not apply — a shared internal
 *   primitive, like Slot / Thumb / Track. Never exported from the package
 *   barrel.
 *
 * @example
 * ```tsx
 * <Presence present={open}>
 *   <div className="lq-popup" />  // CSS keys enter/exit off [data-state]
 * </Presence>
 * ```
 */
import {
  type AnimationEvent,
  cloneElement,
  type ReactElement,
  type Ref,
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import { flushSync } from "react-dom"

import { useMergedRefs } from "./merge-refs"

/** The machine's states; `"unmounted"` renders nothing at all. */
type PresenceState = "entering" | "mounted" | "exiting" | "unmounted"

// React uses the server snapshot for both SSR and the first hydration render.
// Stable functions avoid resubscribing; this store owns no external resources.
const subscribeNoop = (): (() => void) => () => {}
const getClientSnapshot = (): boolean => false
const getServerSnapshot = (): boolean => true

/**
 * Whether an enter/exit animation can run and should be awaited: `matchMedia`
 * exists (it does not under SSR or legacy jsdom) and the user has not asked
 * for reduced motion. When false, presence is synchronous both ways.
 */
const canAnimate = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Props that {@link Presence} reads from / stamps onto its element child. */
interface PresenceChildProps {
  readonly "data-state"?: string
  readonly onAnimationEnd?: (event: AnimationEvent<HTMLElement>) => void
  readonly ref?: Ref<HTMLElement>
}

/** Props for {@link Presence}: `present` in, `data-state` on the child out. */
export interface PresenceProps {
  /** Whether the child should be presented. Flipping it off plays the exit. */
  readonly present: boolean

  /**
   * The single element to present. It is rendered as-is (no wrapper) with
   * `data-state` stamped on it; its own props and ref are preserved.
   */
  readonly children: ReactElement<PresenceChildProps>
}

/**
 * Presents its single element child through the
 * `unmounted → entering → mounted → exiting → unmounted` machine. See
 * {@link PresenceProps}. Returns `null` only while unmounted.
 */
export const Presence = ({ present, children }: PresenceProps): ReactElement | null => {
  const isServerSnapshot = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot)
  const [state, setState] = useState<PresenceState>(() =>
    present ? (isServerSnapshot || !canAnimate() ? "mounted" : "entering") : "unmounted",
  )

  // Hydrated content stays at rest when React switches to the client snapshot;
  // only later present changes start transitions. Ordinary CSR mounts still
  // enter immediately, preserving Presence's existing client-only contract.

  // Adjust on a `present` flip DURING RENDER (never in an effect): React
  // immediately re-renders with the new state before committing, so the exit
  // state lands in the same commit as the flip — the node is preserved and no
  // null frame is ever painted. While `present` is true the state is always
  // `entering`/`mounted` (a mid-exit reopen re-enters below), so closing
  // always exits from a mounted state.
  const [prevPresent, setPrevPresent] = useState(present)
  if (present !== prevPresent) {
    setPrevPresent(present)
    if (present) setState(canAnimate() ? "entering" : "mounted")
    else setState(canAnimate() ? "exiting" : "unmounted")
  }

  // The node's own animationend advances the machine: the enter settles as
  // mounted, the exit unmounts. The target guard keeps bubbled descendant
  // animations from advancing it; the functional update keeps an abandoned
  // exit's late animationend from touching anything but the current state.
  const onAnimationEnd = (event: AnimationEvent<HTMLElement>): void => {
    children.props.onAnimationEnd?.(event)
    if (event.target !== event.currentTarget) return
    setState((current) => (current === "entering" ? "mounted" : current === "exiting" ? "unmounted" : current))
  }

  // An externally killed animation (ancestor `display: none`, node hidden…)
  // fires `animationcancel` instead of `animationend` — with no reaction the
  // node strands mid-machine (an exiting node would stay mounted forever).
  // React has no synthetic `onAnimationCancel`, so the listener is native.
  // The computed-name guard discriminates the external kill (the canceled
  // animation is STILL among the node's specified `animation-name`s) from the
  // browser replacing the animation on an enter ↔ exit swap (the abandoned
  // animation's name is gone from the computed list — the machine holds).
  const nodeRef = useRef<HTMLElement | null>(null)
  const onAnimationCancel = useCallback((event: Event): void => {
    const node = nodeRef.current
    if (node === null || event.target !== node) return
    const canceled = (event as Event & { animationName?: unknown }).animationName
    if (typeof canceled !== "string") return
    const specified = window.getComputedStyle(node).animationName.split(",")
    if (!specified.some((name) => name.trim() === canceled)) return
    // A native (non-React) listener gets no automatic sync flush — without
    // flushSync the unmount would lag a task behind the kill, leaving the
    // dead node painted (Radix Presence flushes its native listeners the
    // same way).
    flushSync(() => {
      setState((current) => (current === "entering" ? "mounted" : current === "exiting" ? "unmounted" : current))
    })
  }, [])
  const attachNode = useCallback(
    (node: HTMLElement | null): void => {
      nodeRef.current?.removeEventListener("animationcancel", onAnimationCancel)
      nodeRef.current = node
      node?.addEventListener("animationcancel", onAnimationCancel)
    },
    [onAnimationCancel],
  )
  const ref = useMergedRefs(children.props.ref, attachNode)

  if (state === "unmounted") return null
  return cloneElement(children, { "data-state": state, onAnimationEnd, ref })
}
