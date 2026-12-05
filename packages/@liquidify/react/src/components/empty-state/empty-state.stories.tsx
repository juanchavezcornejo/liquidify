import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Icon } from "../../icon"
import { Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { EmptyState } from "./empty-state"

/**
 * EmptyState gallery — the catalog page across its content shapes.
 *
 * A no-props wrapper (mirroring Alert's gallery pattern) sidesteps Storybook's
 * `args` typing, since EmptyState requires `title`. No in-story provider
 * wrappers — the dark scheme is the Storybook global toggle (ADR-0020).
 */
const EmptyStateGallery = (): ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="The empty-state scenarios: Basic (icon + title + description), Search (a no-results message), and With actions (a recovery action pair as children)."
    >
      <Stack gap="var(--lq-space-32)">
        <EmptyState
          title="No Bookmarks"
          icon={<Icon name="bookmark" />}
          description="Bookmarked pages will appear here."
        />
        <EmptyState
          title='No Results for "parrot"'
          icon={<Icon name="search" />}
          description="Check the spelling or try a new search."
        />
        <EmptyState
          title="No Network Connection"
          icon={<Icon name="wifi-slash" />}
          description="Check your connection and try again."
        >
          <Button aria-label="Retry" variant="borderedProminent">
            Retry
          </Button>
          <Button aria-label="Open Settings" variant="plain">
            Open Settings
          </Button>
        </EmptyState>
      </Stack>
    </StoryBlock>

    <StoryBlock
      title="Content"
      details="The With actions composition in isolation — the full icon → title → description → children hierarchy, with a filled-capsule primary action and a plain-text secondary action."
    >
      {/* Title differs from the States & Content instance above: EmptyState's
          <section aria-labelledby> maps to a region landmark, and axe's
          landmark-unique rule (rightly) rejects two landmarks sharing one
          accessible name on the same page. */}
      <EmptyState
        title="Connection Lost"
        icon={<Icon name="wifi-slash" />}
        description="Check your connection and try again."
      >
        <Button aria-label="Retry" variant="borderedProminent">
          Retry
        </Button>
        <Button aria-label="Open Settings" variant="plain">
          Open Settings
        </Button>
      </EmptyState>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/EmptyState",
  component: EmptyStateGallery,
} satisfies Meta<typeof EmptyStateGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
