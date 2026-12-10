"use client"

import { Sidebar } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function MailFolders() {
  return (
    <Sidebar aria-label="Mail folders" defaultValue="inbox">
      <Sidebar.Item key="inbox" value="inbox" aria-label="Inbox">
        Inbox
      </Sidebar.Item>
      <Sidebar.Group key="archive" label="Archive" aria-label="Archive">
        <Sidebar.Item key="last-year" value="last-year" aria-label="Last year">
          Last year
        </Sidebar.Item>
      </Sidebar.Group>
    </Sidebar>
  )
}
