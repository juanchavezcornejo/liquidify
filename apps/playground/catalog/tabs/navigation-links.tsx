"use client"

import { Icon, Tabs, Text } from "@liquidify/react"
import { useEffect, useState } from "react"
import "@liquidify/react/styles.css"

const destinations = [
  { href: "#admission", label: "Admission", icon: "tag", detail: "Admission is free on Saturday mornings." },
  { href: "#hours", label: "Hours", icon: "calendar", detail: "The gallery is open from 10 a.m. to 6 p.m." },
] as const

function currentRoute() {
  return window.location.hash || "#admission"
}

export default function VenueGuide() {
  const [route, setRoute] = useState("#admission")

  useEffect(() => {
    const readRoute = () => setRoute(currentRoute())
    readRoute()
    window.addEventListener("hashchange", readRoute)
    return () => window.removeEventListener("hashchange", readRoute)
  }, [])

  const destination = destinations.find((item) => item.href === route)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <Tabs
        aria-label="Visitor guide"
        value={route}
        onChange={(href) => {
          window.location.hash = href
        }}
      >
        {destinations.map(({ href, label, icon }) => (
          <Tabs.Item key={href} href={href} label={label} icon={<Icon name={icon} />} />
        ))}
      </Tabs>
      <Text as="p">{destination?.detail ?? "Choose a section of the visitor guide."}</Text>
    </div>
  )
}
