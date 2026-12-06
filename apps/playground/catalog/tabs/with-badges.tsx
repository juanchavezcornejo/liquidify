"use client"

import { Icon, Tabs, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function InboxTabs() {
  return (
    <Tabs aria-label="Messages" contentPlacement="bottom">
      <Tabs.Item key="inbox" value="inbox" label="Inbox" icon={<Icon name="tray" />} badge={8}>
        <Text as="p">Eight messages need a reply.</Text>
      </Tabs.Item>
      <Tabs.Item key="sent" value="sent" label="Sent" icon={<Icon name="paperplane" />}>
        <Text as="p">Your last reply was sent today.</Text>
      </Tabs.Item>
    </Tabs>
  )
}
