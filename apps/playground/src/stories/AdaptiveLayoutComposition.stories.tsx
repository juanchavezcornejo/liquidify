import { GlassPrimitive } from "@liquidify/glass"
import {
  type AdaptiveBarState,
  AdaptiveLayoutProvider,
  AppBar,
  Button,
  ExpandableBarRegion,
  MinimizableBarRegion,
  NavigationSplitView,
  TextField,
  useAdaptiveLayoutInteraction,
  useNavigationSplitView,
} from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { type ComponentPropsWithRef, useRef, useState } from "react"
import { createPortal } from "react-dom"
import "./adaptive-layout-composition.css"

const meta = { title: "Templates/Navigation split view", parameters: { layout: "fullscreen" } } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

function Content() {
  return (
    <div className="lq-adaptive-composition-content">
      <h1>Your application, your interactions</h1>
      <p>Scroll, edit a draft, and use the two groups independently. Each control owns its action.</p>
      {Array.from({ length: 24 }, (_, i) => `Section ${i + 1}`).map((heading) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>Application content stays mounted while layout presentation changes.</p>
        </section>
      ))}
    </div>
  )
}

function ActionGroup({ label, side }: { label: string; side: "top" | "bottom" }) {
  const [count, setCount] = useState(0)
  return (
    <ExpandableBarRegion
      actionLabels={{ expand: "Expand actions", close: "Close actions" }}
      label={label}
      side={side}
      items={[
        {
          id: "increment",
          content: (
            <Button aria-label={`Count ${count}`} variant="glass" onClick={() => setCount((n) => n + 1)}>
              Count {count}
            </Button>
          ),
        },
        {
          id: "done",
          content: ({ close }) => (
            <Button aria-label="Done" variant="glass" onClick={close}>
              Done
            </Button>
          ),
        },
      ]}
    />
  )
}

export const IndependentActionGroups: Story = {
  name: "Reusable · Independent action groups",
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Independent actions"
      showSidebar={false}
      topBar={{ end: <ActionGroup label="Top actions" side="bottom" /> }}
      bottomBar={{
        center: <TextField aria-label="Application draft" placeholder="Your draft" />,
        end: <ActionGroup label="Bottom actions" side="top" />,
      }}
    >
      <Content />
    </NavigationSplitView>
  ),
}

export const IndependentBars: Story = {
  name: "Reusable · Independent scroll policies",
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Independent bars"
      showSidebar={false}
      topBar={{
        scrollBehavior: "pinned",
        end: (
          <Button aria-label="Always available" onClick={() => {}}>
            Always available
          </Button>
        ),
      }}
      bottomBar={{
        scrollBehavior: "minimize",
        center: (
          <MinimizableBarRegion
            grow
            expandLabel="Restore draft"
            items={[
              {
                id: "draft",
                content: <TextField aria-label="Retained draft" placeholder="This draft survives minimization" />,
              },
            ]}
          />
        ),
      }}
    >
      <Content />
    </NavigationSplitView>
  ),
}

function SidebarExample() {
  const [open, setOpen] = useState(true)
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Controlled sidebar"
      value={open ? "all" : "detailOnly"}
      onChange={(visibility) => setOpen(visibility !== "detailOnly")}
      sidebar={
        <div className="lq-adaptive-composition-panel">
          <h2>Workspace</h2>
          <Button aria-label="Close from sidebar" onClick={() => setOpen(false)}>
            Close from sidebar
          </Button>
        </div>
      }
      sidebarToggle={(layout) => (
        <Button
          aria-label="Workspace"
          variant="glass"
          aria-expanded={layout?.sidebarOpen}
          onClick={() => setOpen((value) => !value)}
        >
          Workspace
        </Button>
      )}
      topBar={{
        end: (
          <Button aria-label="Toggle externally" onClick={() => setOpen((value) => !value)}>
            Toggle externally
          </Button>
        ),
      }}
    >
      <Content />
    </NavigationSplitView>
  )
}
export const ControlledSidebar: Story = { name: "Reusable · Controlled sidebar", render: () => <SidebarExample /> }

function PortalEditor({ close }: { close: () => void }) {
  useAdaptiveLayoutInteraction({ active: true, target: "bottom" })
  return createPortal(
    <GlassPrimitive className="lq-adaptive-composition-editor">
      <TextField aria-label="Portaled draft" placeholder="Edit while the bottom bar stays available" />
      <Button aria-label="Close editor" onClick={close}>
        Close editor
      </Button>
    </GlassPrimitive>,
    document.body,
  )
}
function PortalExample() {
  const [editing, setEditing] = useState(false)
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Explicit overlay registration"
      showSidebar={false}
      topBar={{
        scrollBehavior: "hide",
        end: (
          <Button aria-label="Open editor" onClick={() => setEditing(true)}>
            Open editor
          </Button>
        ),
      }}
      bottomBar={{ scrollBehavior: "hide", center: <Button aria-label="Bottom controls">Bottom controls</Button> }}
    >
      <Content />
      {editing && <PortalEditor close={() => setEditing(false)} />}
    </NavigationSplitView>
  )
}
export const PortalInteraction: Story = { name: "Reusable · Portaled editor", render: () => <PortalExample /> }

function appBarAttributes(props: ComponentPropsWithRef<"header">) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...attributes } = props
  return attributes
}

function HeadlessExample() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const [top, setTop] = useState<AdaptiveBarState>("expanded")
  const controller = useNavigationSplitView({
    rootRef,
    scrollRef,
    topBar: { state: top, onStateChange: setTop },
    bottomBar: { scrollBehavior: "hide" },
  })
  return (
    <AdaptiveLayoutProvider controller={controller}>
      <section {...controller.getRootProps({ className: "lq-adaptive-headless" })}>
        <AppBar
          {...appBarAttributes(controller.getBarProps("top"))}
          placement="top"
          className="lq-adaptive-headless-bar"
          slots={{
            start: <strong>Existing page shell</strong>,
            end: (
              <Button aria-label="Restore" onClick={() => setTop("expanded")}>
                Restore
              </Button>
            ),
          }}
        />
        <main
          {...controller.getScrollProps({
            className: "lq-adaptive-headless-scroll",
            "aria-label": "Custom scroll surface",
          })}
        >
          <Content />
        </main>
        <AppBar
          {...appBarAttributes(controller.getBarProps("bottom"))}
          placement="bottom"
          className="lq-adaptive-headless-bar"
          style={{ visibility: controller.bottomBarState === "hidden" ? "hidden" : "visible" }}
          slots={{
            center: (
              <Button aria-label="Independent bottom controls" onClick={() => controller.expand("bottom")}>
                Independent bottom controls
              </Button>
            ),
          }}
        />
      </section>
    </AdaptiveLayoutProvider>
  )
}
export const HeadlessShell: Story = { name: "Reusable · Headless custom shell", render: () => <HeadlessExample /> }

export const DefaultReusableLayout: Story = {
  name: "Reusable · Default layout",
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Adaptive workspace"
      navigation={<Button aria-label="Workspace">Workspace</Button>}
    >
      <Content />
    </NavigationSplitView>
  ),
}
