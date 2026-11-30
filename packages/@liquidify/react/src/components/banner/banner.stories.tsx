"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Banner } from "./banner"

/**
 * Banner stories — LQ-751 (Phase 5).
 *
 * Minimal scaffold gallery: the two locked StorySections from spec.md
 * ("States & Content", "Styles"). No in-story provider wrappers — dark scheme
 * is the Storybook global toggle (ADR-0020, `no_story_styling`).
 *
 * @remarks
 * Renders the pre-implementation skeleton — the gallery will visually flesh
 * out once `/implement` lands the real Banner behind this same API.
 */
const BannerGallery = (): React.ReactElement => {
  return (
    <Stack>
      <StoryBlock
        title="States & Content"
        details="title-only, title+message, title+message+actions+dismiss, and non-dismissible."
      >
        <Row gap="var(--lq-space-12)">
          <Banner dismissLabel={"Dismiss"} title="Update available" />
          <Banner dismissLabel={"Dismiss"} title="Update available" message="A new version is ready to install." />
          <Banner
            dismissLabel={"Dismiss"}
            title="Upload failed"
            message="Check your connection and try again."
            actions={[{ id: "retry", label: "Retry" }]}
            dismissible
          />
          <Banner
            dismissLabel={"Dismiss"}
            title="Upload failed"
            message="Check your connection and try again."
            actions={[{ id: "retry", label: "Retry", disabled: true }]}
            dismissible
          />
          <Banner
            title="Scheduled maintenance"
            message="Service pauses Sunday 02:00–03:00 UTC."
            actions={[{ id: "details", label: "Details" }]}
            dismissible={false}
          />
        </Row>
      </StoryBlock>

      <StoryBlock title="Styles" details="The five status severities, each with its default glyph + accent.">
        <Row gap="var(--lq-space-12)">
          <Banner dismissLabel={"Dismiss"} title="Info" status="info" message="Info message." dismissible />
          <Banner dismissLabel={"Dismiss"} title="Success" status="success" message="Success message." dismissible />
          <Banner dismissLabel={"Dismiss"} title="Warning" status="warning" message="Warning message." dismissible />
          <Banner dismissLabel={"Dismiss"} title="Error" status="error" message="Error message." dismissible />
          <Banner dismissLabel={"Dismiss"} title="Neutral" status="neutral" message="Neutral message." dismissible />
        </Row>
      </StoryBlock>
    </Stack>
  )
}

const meta = {
  title: "Presentational/Banner",
  component: BannerGallery,
} satisfies Meta<typeof BannerGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
