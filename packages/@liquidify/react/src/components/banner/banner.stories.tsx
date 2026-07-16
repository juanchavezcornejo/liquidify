"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Banner } from "./banner"
// TEMPORARY (LQ-751 phase-5 staging): side-effect import of Banner's staged CSS
// so local Storybook / e2e renders carry its rules. The serial lander merges
// styles/phase5/banner.css into styles.css and removes THIS import — see the
// header of that file.
import "../../styles/phase5/banner.css"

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
      <StoryBlock title="States & Content" details="title-only, title+message, and title+message+actions+dismiss.">
        <Row gap="var(--lq-space-12)">
          <Banner title="Update available" />
          <Banner title="Update available" message="A new version is ready to install." />
          <Banner
            title="Upload failed"
            message="Check your connection and try again."
            actions={[{ id: "retry", label: "Retry" }]}
            dismissible
          />
          <Banner
            title="Upload failed"
            message="Check your connection and try again."
            actions={[{ id: "retry", label: "Retry", disabled: true }]}
            dismissible
          />
        </Row>
      </StoryBlock>

      <StoryBlock title="Styles" details="The five status severities, each with its default glyph + accent.">
        <Row gap="var(--lq-space-12)">
          <Banner title="Info" status="info" message="Info message." dismissible />
          <Banner title="Success" status="success" message="Success message." dismissible />
          <Banner title="Warning" status="warning" message="Warning message." dismissible />
          <Banner title="Error" status="error" message="Error message." dismissible />
          <Banner title="Neutral" status="neutral" message="Neutral message." dismissible />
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
