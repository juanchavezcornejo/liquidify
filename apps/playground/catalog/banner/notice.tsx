"use client"

import "@liquidify/react/styles.css"

import { Banner, type BannerStatus } from "@liquidify/react"

export default function ProjectNotice({
  title = "Review starts Monday",
  status = "info",
}: {
  title?: string
  status?: BannerStatus
}) {
  return (
    <Banner
      title={title}
      status={status}
      message="The field guide is ready for the editorial team."
      dismissible={false}
    />
  )
}
