"use client"

import "@liquidify/react/styles.css"

import { Banner, type BannerStatus } from "@liquidify/react"

const notices: readonly { status: BannerStatus; title: string }[] = [
  { status: "info", title: "Review starts Monday" },
  { status: "success", title: "Changes published" },
  { status: "warning", title: "Storage nearly full" },
  { status: "error", title: "Upload failed" },
  { status: "neutral", title: "Project archived" },
]
export default function StatusSeverities() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      {notices.map(({ status, title }) => (
        <Banner key={status} status={status} title={title} dismissible={false} />
      ))}
    </div>
  )
}
