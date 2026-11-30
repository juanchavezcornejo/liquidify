"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { PageControl } from "../components/page-control/page-control"

const RegressionFixture = (): React.ReactElement => {
  const [continuous, setContinuous] = useState<number[]>([])
  const [discrete, setDiscrete] = useState<number[]>([])
  const [large, setLarge] = useState<number[]>([])
  const [page, setPage] = useState(19)
  const [count, setCount] = useState(40)
  const [accept, setAccept] = useState(true)
  const [disabled, setDisabled] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [requested, setRequested] = useState<number[]>([])
  return (
    <main className="page-control-regression-fixture">
      <style>{`.page-control-regression-fixture { padding: 1rem; max-inline-size: 100%; box-sizing: border-box; }
      .page-control-regression-fixture section { margin-block: 1rem; }
      .page-control-regression-window { inline-size: 16rem; max-inline-size: 100%; }
      .page-control-regression-custom { --lq-page-control-dot: 1rem; --lq-page-control-dot-active: 1.5rem; }
    `}</style>
      <section>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="Touch continuous"
          count={4}
          onChange={(value) => setContinuous((values) => [...values, value])}
        />
        <output data-testid="continuous-events">{JSON.stringify(continuous)}</output>
      </section>
      <section>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="Touch discrete"
          count={4}
          allowsContinuousInteraction={false}
          onChange={(value) => setDiscrete((values) => [...values, value])}
        />
        <output data-testid="discrete-events">{JSON.stringify(discrete)}</output>
      </section>
      <section>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="Touch large"
          count={4}
          size="large"
          onChange={(value) => setLarge((values) => [...values, value])}
        />
        <output data-testid="large-events">{JSON.stringify(large)}</output>
      </section>
      <section dir="rtl">
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="RTL pages"
          count={4}
          defaultValue={1}
        />
        <div dir="ltr">
          <PageControl
            getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
            aria-label="LTR override"
            count={4}
            defaultValue={1}
          />
        </div>
      </section>
      <section className="page-control-regression-window" data-testid="window-container">
        {mounted && (
          <PageControl
            getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
            id="windowed"
            aria-label="Windowed pages"
            count={count}
            value={Math.min(page, Math.max(0, count - 1))}
            disabled={disabled}
            onChange={(value) => {
              setRequested((values) => [...values, value])
              if (accept) setPage(value)
            }}
            backgroundDisplay="interacting"
          />
        )}
      </section>
      <output data-testid="requested-pages">{JSON.stringify(requested)}</output>
      <button type="button" onClick={() => setPage(0)}>
        First page
      </button>
      <button type="button" onClick={() => setPage(count - 1)}>
        Last page
      </button>
      <button type="button" onClick={() => setCount(count === 40 ? 2 : 40)}>
        Change count
      </button>
      <button type="button" onClick={() => setAccept(!accept)}>
        Toggle acceptance
      </button>
      <button type="button" onClick={() => setDisabled(!disabled)}>
        Toggle disabled
      </button>
      <button type="button" onClick={() => setMounted(!mounted)}>
        Toggle mount
      </button>
      <section lang="ar" dir="rtl">
        <PageControl
          aria-label="صفحات"
          count={40}
          defaultValue={19}
          getPageLabel={(index, total) =>
            `الصفحة ${new Intl.NumberFormat("ar", { numberingSystem: "arab" }).format(index + 1)} من ${new Intl.NumberFormat("ar", { numberingSystem: "arab" }).format(total)}`
          }
        />
      </section>
      <section>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="Backed pages"
          count={4}
          backgroundDisplay="always"
        />
      </section>
      <section>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          aria-label="Customized pages"
          count={40}
          defaultValue={19}
          className="page-control-regression-custom"
        />
      </section>
      <button type="button">Outside focus</button>
    </main>
  )
}

const meta = { title: "Internal/PageControl regressions", component: RegressionFixture } satisfies Meta<
  typeof RegressionFixture
>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
