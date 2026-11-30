"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { type ReactNode, useState } from "react"
import type { NavigationSplitViewVisibility } from "../../shared/use-navigation-split-view"
import { ScrollStack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { CodeBlock } from "../code-block/code-block"
import { Figure } from "../figure/figure"
import { GroupBox } from "../group-box/group-box"
import { Heading } from "../heading/heading"
import { NavigationStack } from "../navigation-stack/navigation-stack"
import { Table } from "../table/table"
import { Text } from "../text/text"
import { NavigationSplitView } from "./navigation-split-view"

const meta = {
  title: "Controls/NavigationSplitView",
  component: NavigationSplitView,
  args: {
    skipLinkLabel: "Skip to content",
    sidebarToggleLabels: { show: "Show sidebar", hide: "Hide sidebar" },
    children: <p>Application content</p>,
  },
} satisfies Meta<typeof NavigationSplitView>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <NavigationSplitView
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        {...args}
      />
    </StoryBlock>
  ),
}

function controls(disabled: boolean) {
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Workspace"
      sidebar={<p>Projects</p>}
      sidebarToggle={
        <Button aria-label="Workspace" disabled={disabled}>
          Workspace
        </Button>
      }
      topBar={{
        end: (
          <Button aria-label="Save" disabled={disabled}>
            Save
          </Button>
        ),
      }}
      bottomBar={{
        start: (
          <Button aria-label="Back" disabled={disabled}>
            Back
          </Button>
        ),
      }}
    >
      <h1>Application content</h1>
      <p>The application owns its controls and their disabled state.</p>
    </NavigationSplitView>
  )
}

export const ComposedControls: StoryObj<typeof meta> = { render: () => controls(false) }
export const DisabledControls: StoryObj<typeof meta> = { render: () => controls(true) }

/** An independent content composition with no website components or styles. */
function InteriorExample() {
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      compactPresentation="modal"
      title="Field Notes"
      sidebar={<Text>Library navigation</Text>}
      topBar={{
        start: (layout) => (
          <Button aria-label="Navigation" onClick={() => layout.setCompactOpen(true)}>
            Navigation
          </Button>
        ),
      }}
      compactSidebarLabel="Navigation"
      compactSidebar={
        <NavigationStack<string>
          backLabel={"Back"}
          getDestinationKey={(value) => value}
          renderDestination={(value) => (
            <Text as="h2" variant="title2" tabIndex={-1}>
              {value}
            </Text>
          )}
        >
          {(navigation) => (
            <>
              <Text as="h2" variant="title2" tabIndex={-1}>
                Guide
              </Text>
              <Button aria-label="Open chapter" onClick={() => navigation.push("Chapter")}>
                Open chapter
              </Button>
            </>
          )}
        </NavigationStack>
      }
    >
      <GroupBox label={<Heading as="h1">Field Notes</Heading>}>
        <Text as="p">An independent application supplies content and destinations.</Text>
      </GroupBox>
      <GroupBox label={<Heading as="h2">Ownership</Heading>}>
        <Text as="p">Navigation and interactive presentation belong to the library.</Text>
        <Table caption="Ownership">
          <thead>
            <tr>
              <th scope="col">Layer</th>
              <th scope="col">Responsibility</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Library</td>
              <td>Navigation, semantics and interaction</td>
            </tr>
            <tr>
              <td>Application</td>
              <td>Content and routing</td>
            </tr>
          </tbody>
        </Table>
        <CodeBlock
          labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
          source={'const shell = "supplied content";\n'}
          language="typescript"
          filename="example.ts"
        />
        <Figure caption="A supplied illustration">
          <svg role="img" aria-label="A simple landscape" viewBox="0 0 640 180">
            <title>A simple landscape</title>
            <path fill="currentColor" d="M0 180 160 40 280 140 420 20 640 180Z" />
          </svg>
        </Figure>
      </GroupBox>
      <GroupBox>
        <Text as="p" variant="footnote">
          Built with public Liquidify components.
        </Text>
      </GroupBox>
    </NavigationSplitView>
  )
}
export const Interior: StoryObj<typeof meta> = { render: () => <InteriorExample /> }

/** The application owns the layout and scrolling inside its custom sidebar. */
function SidebarExampleContent({ children }: { children: ReactNode }) {
  return (
    <ScrollStack gap="var(--lq-space-16)" pad="var(--lq-space-16)">
      {children}
    </ScrollStack>
  )
}

export const TwoColumns: StoryObj<typeof meta> = {
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      topBar={null}
      bottomBar={null}
      sidebar={(navigation) => (
        <SidebarExampleContent>
          <Text as="h2" variant="title2" tabIndex={-1}>
            Folders
          </Text>
          <Button aria-label="Open document" onClick={() => navigation.setPreferredCompactColumn("detail")}>
            Open document
          </Button>
        </SidebarExampleContent>
      )}
    >
      <Text as="h1" variant="title" tabIndex={-1}>
        Document
      </Text>
    </NavigationSplitView>
  ),
}
export const ThreeColumns: StoryObj<typeof meta> = {
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      topBar={null}
      bottomBar={null}
      sidebar={(navigation) => (
        <SidebarExampleContent>
          <Text as="h2" variant="title2" tabIndex={-1}>
            Folders
          </Text>
          <Button aria-label="Open folder" onClick={() => navigation.setPreferredCompactColumn("content")}>
            Open folder
          </Button>
        </SidebarExampleContent>
      )}
      content={(navigation) => (
        <>
          <Text as="h2" variant="title2" tabIndex={-1}>
            Documents
          </Text>
          <Button aria-label="Open document" onClick={() => navigation.setPreferredCompactColumn("detail")}>
            Open document
          </Button>
        </>
      )}
    >
      <Text as="h1" variant="title" tabIndex={-1}>
        Document
      </Text>
    </NavigationSplitView>
  ),
}

function HiddenAttributeExample() {
  const [hidden, setHidden] = useState(false)
  const [actions, setActions] = useState(0)
  return (
    <>
      <Button aria-label="Hide split view" onClick={() => setHidden(true)}>
        Hide split view
      </Button>
      <Button aria-label="Show split view" onClick={() => setHidden(false)}>
        Show split view
      </Button>
      <input aria-label="Outside split draft" defaultValue="outside" />
      <output aria-label="Split actions">{actions}</output>
      <a href="#hidden-split-view">Reveal split fragment</a>
      <a href="#native-split-view">Reveal native fragment</a>
      <div id="native-split-view" hidden={hidden}>
        <input aria-label="Native split draft" defaultValue="native seed" />
      </div>
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        id="hidden-split-view"
        hidden={hidden}
        title="Native hidden"
        defaultPreferredCompactColumn="detail"
        sidebar={<SidebarExampleContent>Folders</SidebarExampleContent>}
      >
        <h1>Retained document</h1>
        <input aria-label="Split draft" defaultValue="split seed" />
        <Button aria-label="Split action" onClick={() => setActions((count) => count + 1)}>
          Split action
        </Button>
      </NavigationSplitView>
    </>
  )
}

export const HiddenAttribute: StoryObj<typeof meta> = { render: () => <HiddenAttributeExample /> }

function VisibilityExample({ columns }: { columns: 2 | 3 }) {
  const [value, setValue] = useState<NavigationSplitViewVisibility>("automatic")
  const [top, setTop] = useState(false)
  const [bottom, setBottom] = useState(false)
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      value={value}
      onChange={setValue}
      defaultPreferredCompactColumn="detail"
      topBar={top ? { start: <Text>Top controls</Text> } : null}
      bottomBar={bottom ? { start: <Text>Bottom controls</Text> } : null}
      sidebar={
        <Text as="h2" variant="title2">
          Folders
        </Text>
      }
      content={
        columns === 3 ? (
          <Text as="h2" variant="title2">
            Documents
          </Text>
        ) : undefined
      }
    >
      <Text as="h1" variant="title">
        Detail
      </Text>
      {(["automatic", "all", "doubleColumn", "detailOnly"] as const).map((next) => (
        <Button aria-label={next} key={next} onClick={() => setValue(next)}>
          {next}
        </Button>
      ))}
      <Button aria-label={top ? "Hide top bar" : "Show top bar"} onClick={() => setTop(!top)}>
        {top ? "Hide top bar" : "Show top bar"}
      </Button>
      <Button aria-label={bottom ? "Hide bottom bar" : "Show bottom bar"} onClick={() => setBottom(!bottom)}>
        {bottom ? "Hide bottom bar" : "Show bottom bar"}
      </Button>
    </NavigationSplitView>
  )
}
export const TwoColumnVisibility: StoryObj<typeof meta> = { render: () => <VisibilityExample columns={2} /> }
export const ThreeColumnVisibility: StoryObj<typeof meta> = { render: () => <VisibilityExample columns={3} /> }

/** Stable region labels allow browser geometry checks across supported shell configurations. */
export const Geometry: StoryObj<typeof meta> = {
  argTypes: {
    dir: { type: "string", control: "select", options: ["ltr", "rtl"] },
    value: { type: "string", control: "select", options: ["automatic", "all", "doubleColumn", "detailOnly"] },
    showSidebar: { type: "boolean", control: "boolean" },
    sidebarWidth: { type: "string", control: "select", options: ["compact", "regular", "wide"] },
    contentWidth: { type: "string", control: "select", options: ["compact", "regular", "wide"] },
    sidebarPresentation: { type: "string", control: "select", options: ["inset", "overlay"] },
  },
  args: {
    dir: "ltr",
    value: "automatic",
    showSidebar: true,
    sidebarWidth: "regular",
    contentWidth: "regular",
    sidebarPresentation: "inset",
    sidebar: <Button aria-label="Sidebar action">Sidebar action</Button>,
    content: <Button aria-label="Middle action">Middle action</Button>,
    children: <Button aria-label="Detail action">Detail action</Button>,
    topBar: { start: <Button aria-label="Top action">Top action</Button> },
    bottomBar: { start: <Button aria-label="Bottom action">Bottom action</Button> },
    preferredCompactColumn: "sidebar",
  },
  render: (args) => (
    <NavigationSplitView
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      {...args}
    />
  ),
}
export const CallerInert: StoryObj<typeof meta> = {
  ...Geometry,
  args: { ...Geometry.args, sidebarContentProps: { inert: true } },
}

export const LocalizedNavigation: StoryObj<typeof meta> = {
  render: () => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactPresentation="modal"
      navigation={<Button aria-label="Inicio">Inicio</Button>}
      bottomBar={{ defaultState: "minimized" }}
      compactNavigation={{ label: "Menú", expandLabel: "Mostrar navegación" }}
    >
      <p>Contenido</p>
    </NavigationSplitView>
  ),
}

function NestedShellExample() {
  const [hidden, setHidden] = useState(false)
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      data-testid="outer-shell"
      value={hidden ? "detailOnly" : "all"}
      sidebar={<Button aria-label="Outer navigation">Outer navigation</Button>}
      topBar={null}
      bottomBar={null}
    >
      <Button aria-label="Toggle outer sidebar" onClick={() => setHidden(!hidden)}>
        Toggle outer sidebar
      </Button>
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        data-testid="inner-shell"
        sidebar={<Button aria-label="Inner navigation">Inner navigation</Button>}
      >
        <p>Inner detail</p>
      </NavigationSplitView>
    </NavigationSplitView>
  )
}
export const NestedShellProbe: StoryObj<typeof meta> = { render: () => <NestedShellExample /> }
