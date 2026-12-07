"use client"

import { Sidebar } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function ArabicHandbook() {
  return (
    <div lang="ar">
      <Sidebar aria-label="دليل المكتبة" dir="rtl" defaultValue="overview">
        <Sidebar.Section label="المكتبة">
          <Sidebar.Item aria-label="نظرة عامة" value="overview">
            نظرة عامة
          </Sidebar.Item>
          <Sidebar.Group label="دليل الزوار" aria-label="دليل الزوار">
            <Sidebar.Item
              key="reserve"
              value="reserve"
              aria-label="تعليمات حجز غرفة القراءة للمجموعات والفعاليات الخاصة"
            >
              تعليمات حجز غرفة القراءة للمجموعات والفعاليات الخاصة
            </Sidebar.Item>
          </Sidebar.Group>
        </Sidebar.Section>
      </Sidebar>
    </div>
  )
}
