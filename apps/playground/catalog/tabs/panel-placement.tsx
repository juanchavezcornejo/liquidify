"use client"

import { Icon, Tabs, type TabsProps, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function TripTabs({ contentPlacement = "top" }: Pick<TabsProps, "contentPlacement"> = {}) {
  return (
    <Tabs aria-label="Trip details" contentPlacement={contentPlacement}>
      <Tabs.Item key="itinerary" value="itinerary" label="Itinerary" icon={<Icon name="calendar" />}>
        <Text as="p">Departure is at 8 a.m.</Text>
      </Tabs.Item>
      <Tabs.Item key="tickets" value="tickets" label="Tickets" icon={<Icon name="tag" />}>
        <Text as="p">Two train tickets are ready.</Text>
      </Tabs.Item>
    </Tabs>
  )
}
