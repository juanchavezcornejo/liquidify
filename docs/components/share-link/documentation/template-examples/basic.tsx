import { useState } from "react"
import { Icon, ShareLink, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const guide = "https://developer.apple.com/design/human-interface-guidelines/activity-views"

export default function ShareGuide() {
  const [notice, setNotice] = useState("")
  return (
    <div data-doc-example="share-guide" className="share-example">
      <Text as="h3" variant="headline">Activity views</Text>
      <ShareLink
        variant="plain"
        item={guide}
        subject="Activity views"
        message="Apple’s guide to sharing from an app."
        aria-label="Share guide"
        leadingIcon={<Icon name="share" />}
        onClick={() => setNotice("")}
        onShare={(item) => {
          if (typeof navigator.share !== "function") {
            setNotice(`Sharing is unavailable here. Copy this address: ${item}`)
          }
        }}
        onError={() => setNotice(`Sharing failed. Copy this address: ${guide}`)}
      >
        Share guide
      </ShareLink>
      <Text as="p" role="status">{notice}</Text>
    </div>
  )
}
