import { Icon, Tabs, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function AccountSections() {
  return (
    <div data-doc-example="account-sections" className="tabs-example">
      <Tabs aria-label="Account sections" defaultValue="profile" contentPlacement="bottom">
        <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
          <Text as="p">Profile settings for Maya Chen. Your display name appears on shared projects.</Text>
        </Tabs.Item>
        <Tabs.Item value="security" label="Security" icon={<Icon name="shield" />} badge={2}>
          <Text as="p">Security settings. Two devices need a sign-in review.</Text>
        </Tabs.Item>
      </Tabs>
    </div>
  )
}
