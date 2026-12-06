"use client"

import "@liquidify/react/styles.css"
import { Code } from "@liquidify/react/code"
import { Text } from "@liquidify/react/text"

export default function ConnectionSettings({ setting = "config.port" }: { setting?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Text as="p">
        To change the port, edit <Code translate="no">{setting}</Code>. Save the file, then restart the server.
      </Text>
    </div>
  )
}
