"use client"

import { Sidebar } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function GuideLibrary() {
  return (
    <Sidebar aria-label="Guide library" defaultValue="saved">
      <Sidebar.Item key="saved" value="saved" aria-label="Saved guides">
        Saved guides
      </Sidebar.Item>
      <Sidebar.Item key="drafts" value="drafts" disabled aria-label="Private drafts">
        Private drafts
      </Sidebar.Item>
      <Sidebar.Item
        key="guide"
        value="guide"
        href="https://liquidify.dev/en/docs/building-blocks/components/sidebar"
        target="_blank"
      >
        Sidebar guide (opens in a new tab)
      </Sidebar.Item>
    </Sidebar>
  )
}
