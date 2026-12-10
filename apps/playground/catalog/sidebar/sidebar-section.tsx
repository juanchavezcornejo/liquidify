"use client"

import { Sidebar } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function ProjectSections() {
  return (
    <Sidebar aria-label="Project navigation" defaultValue="notes">
      <Sidebar.Section key="workspace" label="Workspace">
        <Sidebar.Item key="notes" value="notes" aria-label="Notes">
          Notes
        </Sidebar.Item>
        <Sidebar.Item key="files" value="files" aria-label="Files">
          Files
        </Sidebar.Item>
      </Sidebar.Section>
      <Sidebar.Section key="team" label="Team">
        <Sidebar.Item key="members" value="members" aria-label="Members">
          Members
        </Sidebar.Item>
      </Sidebar.Section>
    </Sidebar>
  )
}
