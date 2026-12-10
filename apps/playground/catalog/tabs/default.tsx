"use client"

import { Icon, Tabs, type TabsProps, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function AccountTabs({ tint = "blue", disabled = false }: Pick<TabsProps, "tint" | "disabled"> = {}) {
  return (
    <Tabs aria-label="Account settings" contentPlacement="bottom" tint={tint} disabled={disabled}>
      <Tabs.Item key="profile" value="profile" label="Profile" icon={<Icon name="person" />}>
        <Text as="p">Your profile is visible to teammates.</Text>
      </Tabs.Item>
      <Tabs.Item key="security" value="security" label="Security" icon={<Icon name="shield" />}>
        <Text as="p">Two devices are signed in.</Text>
      </Tabs.Item>
    </Tabs>
  )
}
