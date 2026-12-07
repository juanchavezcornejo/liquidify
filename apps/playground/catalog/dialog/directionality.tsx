"use client"

import { Button, Dialog } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function ProjectLanguage() {
  const [open, setOpen] = useState(false)
  const [arabic, setArabic] = useState(true)
  return (
    <div dir={arabic ? "rtl" : "ltr"} lang={arabic ? "ar" : "en"}>
      <Button aria-label={arabic ? "تفاصيل المشروع" : "Project details"} onClick={() => setOpen(true)}>
        {arabic ? "تفاصيل المشروع" : "Project details"}
      </Button>
      <Dialog
        title={arabic ? "تفاصيل المشروع" : "Project details"}
        description={arabic ? "العرض التقديمي جاهز للمراجعة." : "The presentation is ready for review."}
        open={open}
        onOpenChange={setOpen}
        actions={[
          {
            id: "language",
            label: arabic ? "English" : "العربية",
            onClick: (event) => {
              event.preventDefault()
              setArabic(!arabic)
            },
          },
          { id: "close", label: arabic ? "إغلاق" : "Close", role: "cancel" },
        ]}
      />
    </div>
  )
}
