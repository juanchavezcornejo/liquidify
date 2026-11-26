/** Compile-only compatibility boundaries; typechecked by the ordinary React gate. */
import { createRef } from "react"
import { expect, it } from "vitest"
import { ExpandableBarRegion } from "../components/expandable-bar-region/expandable-bar-region"
import { List } from "../components/list/list"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"
import { NavigationSplitView } from "../components/navigation-split-view/navigation-split-view"
import { NavigationStack } from "../components/navigation-stack/navigation-stack"
import { Sidebar } from "../components/sidebar/sidebar"
import { Table } from "../components/table/table"

function compatibleStatePairs() {
  const optionalSelection: { value?: string | null; defaultValue?: string | null } = {
    value: null,
    defaultValue: "seed",
  }
  ;<Sidebar {...optionalSelection} ref={createRef<HTMLElement>()} />
  ;<Sidebar value={null} defaultValue="seed">
    <Sidebar.Group
      aria-label="Group"
      expanded={false}
      defaultExpanded
      ref={createRef<HTMLDivElement>()}
      label="Group"
    />
  </Sidebar>
  ;<List selectionMode="single" value={null} defaultValue="seed" ref={createRef<HTMLDivElement>()}>
    <List.Section>
      <List.Item value="seed" label="Seed" ref={createRef<HTMLInputElement>()} />
    </List.Section>
  </List>
  ;<ExpandableBarRegion open={false} defaultOpen label="Actions" items={[]} ref={createRef<HTMLDivElement>()} />
  ;<MinimizableBarRegion
    minimized={false}
    defaultMinimized
    items={[]}
    expandLabel="Restore"
    ref={createRef<HTMLDivElement>()}
  />
  // These existing exclusive state APIs retain their separate contract.
  // @ts-expect-error Split-view visibility remains an exclusive controlled/default pair.
  ;<NavigationSplitView value="all" defaultValue="automatic">
    Detail
  </NavigationSplitView>
  // @ts-expect-error NavigationStack path remains an exclusive controlled/default pair.
  ;<NavigationStack<string>
    value={[]}
    defaultValue={[]}
    getDestinationKey={(value) => value}
    renderDestination={(value) => value}
  >
    Root
  </NavigationStack>
  // @ts-expect-error Table's independent expansion axis remains exclusive.
  ;<Table items={[]} columns={[]} getRowId={() => "row"} expandedRows={[]} defaultExpandedRows={[]} />
}

it("preserves accepted layout state pairs without broadening existing XOR contracts", () => {
  expect(compatibleStatePairs).toBeTypeOf("function")
})
