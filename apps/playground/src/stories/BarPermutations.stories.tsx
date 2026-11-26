import { Button } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { BarLayout } from "../layouts/BarLayout"
import { BarSearchField } from "../layouts/BarSearchField"
import "./bar-permutations.css"

const combinations = Array.from({ length: 8 }, (_, mask) => ({
  mask,
  start: Boolean(mask & 1),
  center: Boolean(mask & 2),
  end: Boolean(mask & 4),
}))
const policies = [
  { shouldShrink: false, shouldGrow: false },
  { shouldShrink: true, shouldGrow: false },
  { shouldShrink: false, shouldGrow: true },
  { shouldShrink: true, shouldGrow: true },
]

function BarPermutations({ direction = "ltr" }: { direction?: "ltr" | "rtl" }) {
  return (
    <main className="lq-bar-permutations">
      <h1>Bar layout permutations</h1>
      <p>
        32 configurations: eight slot combinations × four shrink/grow policies. Each appears at the top and bottom of a
        320px and 768px canvas, with visualDebug enabled (128 bars).
      </p>
      <p>
        Start is left; center is center; end is right. Empty slots remain empty. Side actions are deliberately unequal
        in width. Scroll each preview horizontally when needed. Change direction in Storybook controls.
      </p>
      {combinations.map(({ mask, start, center, end }) => {
        const label = [start && "Start", center && "Center", end && "End"].filter(Boolean).join(" + ") || "Empty"
        return (
          <section key={mask} aria-labelledby={`slots-${mask}`}>
            <h2 id={`slots-${mask}`}>{label}</h2>
            {policies.map((policy) => {
              const id = `${mask}-${Number(policy.shouldShrink)}-${Number(policy.shouldGrow)}`
              return (
                <article key={id} className="lq-bar-permutation-case" data-permutation={id}>
                  <h3>
                    shouldShrink: {String(policy.shouldShrink)} · shouldGrow: {String(policy.shouldGrow)}
                  </h3>
                  <div className="lq-bar-permutation-previews">
                    {[320, 768].map((width) => (
                      <figure key={width}>
                        <figcaption>
                          {width === 320 ? "Compact" : "Wide"} · {width}px · {direction.toUpperCase()}
                        </figcaption>
                        <section
                          className="lq-bar-permutation-scroll"
                          // biome-ignore lint/a11y/noNoninteractiveTabindex: Enable keyboard scrolling of the preview.
                          tabIndex={0}
                          aria-label={`${label}, ${id}, ${width}px preview`}
                        >
                          <div className="lq-bar-permutation-canvas" style={{ width }} dir={direction}>
                            {(["Top", "Bottom"] as const).map((position) => (
                              <div key={position} className="lq-bar-permutation-position">
                                <span>{position}</span>
                                <BarLayout
                                  {...policy}
                                  visualDebug
                                  aria-label={`${position} bar`}
                                  start={
                                    start ? (
                                      <>
                                        <Button aria-label="Back to collection" variant="glass">
                                          Back to collection
                                        </Button>
                                        <Button aria-label="Edit" variant="glass">
                                          Edit
                                        </Button>
                                      </>
                                    ) : undefined
                                  }
                                  center={center ? <BarSearchField /> : undefined}
                                  end={
                                    end ? (
                                      <Button aria-label="Done" variant="glass">
                                        Done
                                      </Button>
                                    ) : undefined
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        </section>
                      </figure>
                    ))}
                  </div>
                </article>
              )
            })}
          </section>
        )
      })}
    </main>
  )
}

const meta: Meta<typeof BarPermutations> = {
  title: "Templates/Bar permutations",
  component: BarPermutations,
  parameters: { layout: "fullscreen" },
  args: { direction: "ltr" },
  argTypes: { direction: { control: "inline-radio", options: ["ltr", "rtl"] } },
}
export default meta
type Story = StoryObj<typeof meta>
export const All: Story = {}
