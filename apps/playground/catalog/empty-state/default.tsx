"use client"

import { EmptyState } from "@liquidify/react/empty-state"
import { Icon } from "@liquidify/react/icon"
import "@liquidify/react/styles.css"

export default function App({ title = "No bookmarks yet" }: { title?: string } = {}) {
  return <EmptyState title={title} icon={<Icon name="bookmark" />} description="Pages you bookmark will appear here." />
}
