import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Button } from "../components/button/button"
import { EmptyState } from "../components/empty-state/empty-state"

const ReflowFixture = (): ReactElement => (
  <main data-testid="empty-state-reflow">
    <EmptyState title={`https://example.com/${"a".repeat(120)}`} description={"b".repeat(150)} />
    <div dir="rtl">
      <EmptyState title="لا توجد نتائج" headingAs="h3" description="جرّب البحث مرة أخرى عن المحتوى المحفوظ." />
    </div>
    <EmptyState
      title="No saved bookmarks"
      description={
        <span>
          Bookmarks appear here. <a href="#help">Read the bookmarking guide</a>.
        </span>
      }
    >
      <Button aria-label="Add bookmark" variant="borderedProminent">
        Add bookmark
      </Button>
    </EmptyState>
    <EmptyState
      title="Custom description layout"
      description={
        <div
          data-testid="empty-state-custom-grid"
          style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
        >
          <span>First column</span>
          <span>Second column</span>
        </div>
      }
    />
    <EmptyState title="Minimal content" />
    <EmptyState title="Numeric description" description={0} />
  </main>
)

const meta = { title: "Internal/EmptyState reflow", component: ReflowFixture } satisfies Meta<typeof ReflowFixture>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
