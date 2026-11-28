import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [direction, setDirection] = useState<"ltr" | "rtl">("rtl")
  return (
    <main data-doc-example>
      <div className="list-doc-actions"><Button aria-label="Switch text direction" onClick={() => setDirection(current => current === "rtl" ? "ltr" : "rtl")}>Switch text direction</Button></div>
      <div dir={direction}>
        <List aria-label="Bilingual workspace settings">
          <List.Section header="إعدادات مساحة العمل" footer="تلتف التسميات الطويلة عند ضيق المساحة.">
            <List.Item lang="ar" label="إعدادات الحساب وإدارة مساحة العمل" detail={<bdi>Research workspace 123</bdi>} href="#account" disclosure />
            <List.Item lang="fr" label="Préférences de notification et résumés de l’équipe" detail="Chaque semaine" />
          </List.Section>
        </List>
        <div dir="ltr">
          <List aria-label="Local English direction">
            <List.Section header="Local left-to-right content"><List.Item label="Documentation" detail="English" href="#english" disclosure /></List.Section>
          </List>
        </div>
      </div>
      <p id="account" className="list-doc-status">Account destination</p>
      <p id="english" className="list-doc-status">English documentation destination</p>
    </main>
  )
}
