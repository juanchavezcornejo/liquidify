import { GlassMorphGroup, GlassMorphItem } from "@liquidify/glass"
import { Button, Icon } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import "./glass-lq-morph-demo.css"

function MorphDemo() {
  const [state, setState] = useState("separated")
  const [saved, setSaved] = useState(false)
  return (
    <section className="lq-morph-demo">
      <h1>One material. Three arrangements.</h1>
      <p>Separate the controls, unite their surfaces, or compact them into one button.</p>
      <div className="lq-morph-demo-stage">
        <GlassMorphGroup
          transitionKey={state}
          spacing={24}
          className="lq-morph-demo-group"
          data-arrangement={state}
          role="group"
          aria-label="Library actions"
        >
          <GlassMorphItem morphId="search" className="lq-morph-demo-action">
            <Button variant="plain" aria-label="Search" onPress={() => setState("compact")}>
              <Icon name="search" />
            </Button>
          </GlassMorphItem>
          <GlassMorphItem morphId="saved" className="lq-morph-demo-action">
            <Button variant="plain" aria-label="Save" aria-pressed={saved} onPress={() => setSaved(!saved)}>
              <Icon name="bookmark" />
            </Button>
          </GlassMorphItem>
          <GlassMorphItem morphId="sort" className="lq-morph-demo-action">
            <Button variant="plain" aria-label="Sort" onPress={() => setState("united")}>
              <Icon name="chevron-up-down" />
            </Button>
          </GlassMorphItem>
          <GlassMorphItem morphId="compact" className="lq-morph-demo-compact">
            <Button variant="plain" aria-label="Expand actions" onPress={() => setState("separated")}>
              <Icon name="square-grid-2x2" />
              Actions
            </Button>
          </GlassMorphItem>
        </GlassMorphGroup>
      </div>
      <fieldset className="lq-morph-demo-switcher" aria-label="Arrangement">
        {["separated", "united", "compact"].map((value) => (
          <Button
            key={value}
            variant={state === value ? "glass" : "plain"}
            aria-pressed={state === value}
            onPress={() => setState(value)}
          >
            {value}
          </Button>
        ))}
      </fieldset>
      <p>Try switching again before the motion finishes. The spring continues from its current position.</p>
    </section>
  )
}
const meta: Meta = { title: "Glass/Mitosis", component: MorphDemo, parameters: { layout: "fullscreen" } }
export default meta
export const Playground: StoryObj = {}
