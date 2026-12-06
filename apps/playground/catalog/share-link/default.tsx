"use client"
import { Icon, ShareLink, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const guide = "https://developer.apple.com/design/human-interface-guidelines/activity-views"

export default function ShareGuide({ label = "Share guide" }: { label?: string } = {}) {
  const [notice, setNotice] = useState("")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text as="h2" variant="headline">
        Activity views
      </Text>
      <ShareLink
        variant="plain"
        item={guide}
        subject="Activity views"
        message="Apple’s guide to sharing from an app."
        aria-label={label}
        leadingIcon={<Icon name="share" />}
        onClick={() => setNotice("")}
        onShare={(item) => {
          if (typeof navigator.share !== "function") {
            setNotice(`Sharing is unavailable here. Copy this address: ${item}`)
          }
        }}
        onError={() => setNotice(`Sharing failed. Copy this address: ${guide}`)}
      >
        {label}
      </ShareLink>
      <Text as="p" role="status">
        {notice}
      </Text>
    </div>
  )
}
