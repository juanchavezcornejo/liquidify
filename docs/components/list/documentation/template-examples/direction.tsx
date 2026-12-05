import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [direction, setDirection] = useState<"ltr" | "rtl">("rtl")
  return (
    <main data-doc-example="list">
      <div className="list-doc-actions">
        <Button
          variant="bordered"
          tint="indigo"
          aria-label="Switch text direction"
          onClick={() => setDirection((current) => (current === "rtl" ? "ltr" : "rtl"))}
        >
          Switch text direction
        </Button>
      </div>
      <div dir={direction} className="list-doc-direction-groups">
        <List aria-label="Bilingual workspace settings">
          <List.Section
            header={<Text variant="inherit" color="inherit" lang="ar">إعدادات مساحة العمل</Text>}
            footer={<Text variant="inherit" color="inherit" lang="ar">تلتف التسميات الطويلة عند ضيق المساحة.</Text>}
          >
            <List.Item
              key="account"
              lang="ar"
              label="إعدادات الحساب وإدارة مساحة العمل"
              detail={
                <bdi lang="en" dir="ltr">
                  <Text variant="inherit" color="inherit">Research workspace 123</Text>
                </bdi>
              }
              href="#account"
              disclosure
            />
            <List.Item
              key="frequency"
              lang="fr"
              label="Préférences de notification et résumés de l’équipe"
              detail="Chaque semaine"
              detailProps={{ color: "primary" }}
            />
          </List.Section>
        </List>
        <div dir="ltr">
          <List aria-label="Local English direction">
            <List.Section header="Local left-to-right content" labelProps={{ color: "primary" }}>
              <List.Item
                key="documentation"
                label="Documentation"
                detail="English"
                detailProps={{ color: "primary" }}
                href="#english"
                disclosure
              />
            </List.Section>
          </List>
        </div>
      </div>
      <Text as="p" id="account" wrap="breakWord">
        Account destination
      </Text>
      <Text as="p" id="english" wrap="breakWord">
        English documentation destination
      </Text>
    </main>
  )
}
