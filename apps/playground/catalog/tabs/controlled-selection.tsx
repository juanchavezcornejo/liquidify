"use client"

import { Icon, Tabs, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function AccountSections() {
  const [section, setSection] = useState("Profile")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <Tabs aria-label="Account sections" contentPlacement="bottom" value={section} onChange={setSection}>
        <Tabs.Item key="Profile" value="Profile" label="Profile" icon={<Icon name="person" />}>
          <Text as="p">Your display name is Maya Chen.</Text>
        </Tabs.Item>
        <Tabs.Item key="Billing" value="Billing" label="Billing" icon={<Icon name="tag" />}>
          <Text as="p">Your next invoice is due on Friday.</Text>
        </Tabs.Item>
      </Tabs>
      <Text as="p">Selected section: {section}</Text>
    </div>
  )
}
