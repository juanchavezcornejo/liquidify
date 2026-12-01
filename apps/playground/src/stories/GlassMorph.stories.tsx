import { GlassPrimitive } from "@liquidify/glass"
import { GlassEffectContainer } from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"
import { Button, ControlGroup, Icon, Panel, TextField } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { type ReactNode, useId, useRef, useState } from "react"
import { ExpandableActionsComposition, type ExpandableActionsOptions } from "./ExpandableActionsComposition"
import "./glass-morph-demo.css"

function MorphDemo() {
  const firstAction = useRef<HTMLButtonElement>(null)
  const [state, setState] = useState("separated")
  const [saved, setSaved] = useState(false)
  return (
    <section className="lq-morph-demo">
      <h1>One material. Three arrangements.</h1>
      <p>Separate the controls, unite their surfaces, or compact them into one button.</p>
      <div className="lq-morph-demo-stage">
        <GlassEffectContainer
          materialComponent={GlassPrimitive}
          transitionKey={state}
          spacing={24}
          className="lq-morph-demo-group"
          data-arrangement={state}
          role="group"
          aria-label="Library actions"
        >
          <GlassEffectContainer.Item
            morphId="search"
            sourceId="compact"
            present={state !== "compact"}
            keepMounted
            className="lq-morph-demo-action"
          >
            <Button ref={firstAction} variant="plain" aria-label="Search" onClick={() => setState("compact")}>
              <Icon name="search" />
            </Button>
          </GlassEffectContainer.Item>
          <GlassEffectContainer.Item
            morphId="saved"
            sourceId="compact"
            present={state !== "compact"}
            keepMounted
            className="lq-morph-demo-action"
          >
            <Button variant="plain" aria-label="Save" aria-pressed={saved} onClick={() => setSaved(!saved)}>
              <Icon name="bookmark" />
            </Button>
          </GlassEffectContainer.Item>
          <GlassEffectContainer.Item
            morphId="sort"
            sourceId="compact"
            present={state !== "compact"}
            keepMounted
            className="lq-morph-demo-action"
          >
            <Button variant="plain" aria-label="Sort" onClick={() => setState("united")}>
              <Icon name="chevron-up-down" />
            </Button>
          </GlassEffectContainer.Item>
          <GlassEffectContainer.Item
            morphId="compact"
            sourceId="saved"
            returnFocusRef={firstAction}
            present={state === "compact"}
            keepMounted
            className="lq-morph-demo-compact"
          >
            <Button variant="plain" aria-label="Expand actions" onClick={() => setState("separated")}>
              <Icon name="square-grid-2x2" />
              Actions
            </Button>
          </GlassEffectContainer.Item>
        </GlassEffectContainer>
      </div>
      <fieldset className="lq-morph-demo-switcher" aria-label="Arrangement">
        {["separated", "united", "compact"].map((value) => (
          <Button
            aria-label={value}
            key={value}
            variant={state === value ? "glass" : "plain"}
            aria-pressed={state === value}
            onClick={() => setState(value)}
          >
            {value}
          </Button>
        ))}
      </fieldset>
      <p>Try switching again before the motion finishes. The spring continues from its current position.</p>
    </section>
  )
}
const meta: Meta = { title: "Motion/Mitosis", component: MorphDemo, parameters: { layout: "fullscreen" } }
export default meta
export const Playground: StoryObj = {}

function MorphCase({
  title,
  description,
  children,
  panels = false,
  status,
}: {
  title: string
  description: string
  panels?: boolean
  status?: string
  children: (expanded: boolean, collapse: () => void, expand: () => void) => ReactNode
}) {
  const [expanded, setExpanded] = useState(false)
  const helper = useRef<HTMLButtonElement>(null)
  const id = useId()
  const collapse = () => {
    helper.current?.focus()
    setExpanded(false)
  }
  return (
    <section className="lq-morph-demo">
      <h1>{title}</h1>
      <p>{description}</p>
      <Button
        aria-label={expanded ? "Collapse" : "Uncollapse"}
        ref={helper}
        variant="glass"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Collapse" : "Uncollapse"}
      </Button>
      <div className="lq-morph-demo-stage">
        <GlassEffectContainer
          materialComponent={GlassPrimitive}
          id={id}
          role="group"
          aria-label={title}
          transitionKey={expanded}
          spacing={24}
          className={`lq-morph-case-group${panels ? " lq-morph-case-panels" : ""}`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
              event.preventDefault()
              collapse()
            }
          }}
        >
          {children(expanded, collapse, () => setExpanded(true))}
        </GlassEffectContainer>
      </div>
      {status && <output aria-live="polite">{status}</output>}
    </section>
  )
}

const actions = ["Cut", "Copy", "Paste"] as const
const actionIcons = {
  Cut: (
    <Icon
      name="scissors"
      glyph={
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="m8 8 12 12M8 16 20 4" />
        </g>
      }
    />
  ),
  Copy: <Icon name="doc.on.doc" />,
  Paste: (
    <Icon
      name="clipboard"
      glyph={
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M9 5H5v16h14V5h-4" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M8 12h8M8 16h6" />
        </g>
      }
    />
  ),
}

function ActionCase({ controlGroup = false }: { controlGroup?: boolean }) {
  const [lastAction, setLastAction] = useState("No action selected")
  return (
    <MorphCase
      status={lastAction}
      title={controlGroup ? "ControlGroup → Buttons" : "Button → 3 Buttons"}
      description={
        controlGroup
          ? "Separate a shared capsule into three independent controls."
          : "Unfold one action button into three controls."
      }
    >
      {(expanded, _collapse, expand) => (
        <>
          <GlassEffectContainer.Item morphId="origin" sourceId="Copy" present={!expanded} keepMounted>
            {controlGroup ? (
              <ControlGroup aria-label="Editing actions">
                {actions.map((action) => (
                  <Button aria-label={action} key={action} onClick={() => setLastAction(action)}>
                    {action}
                  </Button>
                ))}
              </ControlGroup>
            ) : (
              <Button variant="glass" aria-label="Actions" onClick={expand}>
                <Icon name="square-grid-2x2" />
              </Button>
            )}
          </GlassEffectContainer.Item>
          {actions.map((action) => (
            <GlassEffectContainer.Item key={action} morphId={action} sourceId="origin" present={expanded} keepMounted>
              <Button variant="glass" aria-label={action} onClick={() => setLastAction(action)}>
                {controlGroup ? action : actionIcons[action]}
              </Button>
            </GlassEffectContainer.Item>
          ))}
        </>
      )}
    </MorphCase>
  )
}

export const ControlGroupToButtons: StoryObj = {
  name: "ControlGroup → Buttons",
  render: () => <ActionCase controlGroup />,
}
export const ButtonToThreeButtons: StoryObj = { name: "Button → 3 Buttons", render: () => <ActionCase /> }

export const PanelToThreePanels: StoryObj = {
  name: "Panel → 3 Panels",
  render: () => (
    <MorphCase title="Panel → 3 Panels" description="Split the overview into three separate panels." panels>
      {(expanded) => (
        <>
          <GlassEffectContainer.Item morphId="overview" sourceId="Today" present={!expanded} keepMounted>
            <Panel label="Overview">
              <p>Today, upcoming, and completed.</p>
            </Panel>
          </GlassEffectContainer.Item>
          {[
            { label: "Today", text: "Review the latest draft." },
            { label: "Upcoming", text: "Prepare the next release." },
            { label: "Completed", text: "Publish the release notes." },
          ].map(({ label, text }) => (
            <GlassEffectContainer.Item key={label} morphId={label} sourceId="overview" present={expanded} keepMounted>
              <Panel label={label}>
                <p>{text}</p>
              </Panel>
            </GlassEffectContainer.Item>
          ))}
        </>
      )}
    </MorphCase>
  ),
}

export const ButtonToTextFieldAndClose: StoryObj = {
  name: "Button → TextField + Close",
  render: () => (
    <MorphCase
      title="Button → TextField + Close"
      description="Reveal a search field and close button. Your text stays when collapsed."
    >
      {(expanded, collapse, expand) => (
        <>
          <GlassEffectContainer.Item morphId="search-button" sourceId="search-field" present={!expanded} keepMounted>
            <Button variant="glass" aria-label="Search" onClick={expand}>
              <Icon name="search" />
            </Button>
          </GlassEffectContainer.Item>
          <GlassEffectContainer.Item
            morphId="search-field"
            sourceId="search-button"
            present={expanded}
            keepMounted
            className="lq-morph-case-field"
          >
            <TextField aria-label="Search" placeholder="Search…" />
          </GlassEffectContainer.Item>
          <GlassEffectContainer.Item morphId="close" sourceId="search-button" present={expanded} keepMounted>
            <Button variant="glass" aria-label="Close search" onClick={collapse}>
              <Icon name="xmark" />
            </Button>
          </GlassEffectContainer.Item>
        </>
      )}
    </MorphCase>
  ),
}

function ExpandableSurfaces({ side }: { side: "top" | "bottom" }) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  return (
    <GlassEffectContainer
      materialComponent={GlassPrimitive}
      className="lq-morph-expandable"
      data-side={side}
      spacing={16}
      role="group"
      aria-label={`${side} expansion`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault()
          setOpen(false)
        }
      }}
    >
      <GlassEffectContainer.Item morphId="trigger" className="lq-morph-expandable-trigger">
        <Button
          aria-label={`${open ? "Close" : "Open"} ${side === "top" ? "upward" : "downward"}`}
          variant="glass"
          aria-expanded={open}
          aria-controls={`morph-content-${side}`}
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Open"} {side === "top" ? "upward" : "downward"}
        </Button>
      </GlassEffectContainer.Item>
      <div id={`morph-content-${side}`} className="lq-morph-expandable-content">
        <GlassEffectContainer.Item morphId="search" sourceId="trigger" present={open} keepMounted>
          <TextField
            aria-label={`${side} search`}
            placeholder="Keep a draft here…"
            clearable
            clearLabel="Clear search"
          />
        </GlassEffectContainer.Item>
        <GlassEffectContainer.Item morphId="save" sourceId="trigger" present={open}>
          <Button
            aria-label={saved ? "Saved" : "Save"}
            variant="glassProminent"
            tint="indigo"
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            {saved ? "Saved" : "Save"}
          </Button>
        </GlassEffectContainer.Item>
        <GlassEffectContainer.Item morphId="panel" sourceId="trigger" present={open} keepMounted>
          <Panel label="Draft details">
            <TextField aria-label={`${side} title`} placeholder="Title" />
            <Button aria-label="Done" variant="plain" onClick={() => setOpen(false)}>
              Done
            </Button>
          </Panel>
        </GlassEffectContainer.Item>
      </div>
    </GlassEffectContainer>
  )
}

export const Surfaces: StoryObj = {
  render: () => (
    <section className="lq-morph-demo">
      <h1>Actions that unfold.</h1>
      <p>Open the controls, write a draft, and close them again. Your text stays where you left it.</p>
      <div className="lq-morph-expandable-stage">
        <ExpandableSurfaces side="top" />
        <ExpandableSurfaces side="bottom" />
      </div>
    </section>
  ),
}

export const ExpandableActions: StoryObj<ExpandableActionsOptions> = {
  args: { side: "top", arrangement: "stack", actionCount: 3 },
  argTypes: {
    side: { control: "inline-radio", options: ["top", "bottom"] },
    arrangement: { control: "inline-radio", options: ["stack", "row"] },
    actionCount: { control: "inline-radio", options: [2, 3] },
  },
  render: (args) => (
    <section className="lq-morph-demo">
      <h1>Actions that emerge.</h1>
      <p>Open the button, choose an action, and watch it return. Press Escape or the close button to dismiss.</p>
      <div className="lq-expandable-actions-stage">
        <ExpandableActionsComposition {...args} />
      </div>
    </section>
  ),
}

export const ExpandableActionsComparison: StoryObj = {
  render: () => (
    <section className="lq-morph-demo">
      <h1>Four ways to unfold.</h1>
      <p>The same buttons and motion, arranged above or below their origin. Each example works independently.</p>
      <div className="lq-expandable-actions-comparison">
        {(["stack", "row"] as const).flatMap((arrangement) =>
          (["top", "bottom"] as const).map((side) => (
            <section key={`${side}-${arrangement}`} className="lq-expandable-actions-stage">
              <h2>{`${side === "top" ? "Upward" : "Downward"} ${arrangement}`}</h2>
              <ExpandableActionsComposition side={side} arrangement={arrangement} actionCount={3} />
            </section>
          )),
        )}
      </div>
    </section>
  ),
}
