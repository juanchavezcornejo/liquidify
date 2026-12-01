import { useEffect, useState } from "react"
import { Sidebar } from "@liquidify/react/sidebar"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const topics = [
  {
    id: "borrowing",
    title: "Borrowing",
    content: "Keep a field guide for three weeks. Renew it if nobody has a hold.",
  },
  {
    id: "returns",
    title: "Returns",
    content: "Leave books at the library desk or in the overnight return box.",
  },
]

export default function Handbook() {
  const [current, setCurrent] = useState<string | null>(null)

  useEffect(() => {
    function readDestination() {
      const hash = window.location.hash
      const topic = topics.find((entry) => hash === `#handbook-${entry.id}`)
      setCurrent(topic?.id ?? null)
    }
    readDestination()
    window.addEventListener("hashchange", readDestination)
    return () => window.removeEventListener("hashchange", readDestination)
  }, [])

  return (
    <div data-doc-example="handbook" className="library-example">
      <Sidebar aria-label="Reader handbook" value={current}>
        <Sidebar.Section label="Reader handbook">
          {topics.map((topic) => (
            <Sidebar.Item key={topic.id} value={topic.id} href={`#handbook-${topic.id}`}>
              {topic.title}
            </Sidebar.Item>
          ))}
        </Sidebar.Section>
      </Sidebar>
      <div className="library-detail">
        {topics.map((topic) => (
          <section className="library-topic" key={topic.id}>
            <Text as="h3" variant="headline" id={`handbook-${topic.id}`}>
              {topic.title}
            </Text>
            <Text as="p">{topic.content}</Text>
          </section>
        ))}
      </div>
    </div>
  )
}
