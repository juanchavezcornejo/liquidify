"use client"

import { Icon, Tabs, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function ProjectTabs() {
  return (
    <Tabs aria-label="Project tools" contentPlacement="bottom">
      <Tabs.Item key="overview" value="overview" label="Overview" icon={<Icon name="house" />}>
        <Text as="p">Your project is on schedule.</Text>
      </Tabs.Item>
      <Tabs.Item key="billing" value="billing" label="Billing" disabled icon={<Icon name="tag" />}>
        <Text as="p">Billing is managed by your administrator.</Text>
      </Tabs.Item>
      <Tabs.Item key="files" value="files" label="Files" icon={<Icon name="doc-text" />}>
        <Text as="p">Three project files are shared.</Text>
      </Tabs.Item>
    </Tabs>
  )
}
