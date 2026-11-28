"use client"
import { IncreaseContrast, Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Tabs, type TabsProps } from "../components/tabs/tabs"

const icon = (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="7" fill="currentColor" />
  </svg>
)
function Editor({ id }: { id: string }) {
  const [draft, setDraft] = useState(id)
  return <input aria-label={`Draft ${id}`} value={draft} onChange={(e) => setDraft(e.target.value)} />
}
const cells = (editor = false, reversed = false) =>
  (reversed ? ["c", "b", "a"] : ["a", "b", "c"]).map((v) => (
    <Tabs.Item key={v} value={v} label={v.toUpperCase()} icon={icon}>
      {editor ? <Editor id={v} /> : `Panel ${v}`}
    </Tabs.Item>
  ))
function Controlled({ mode }: { mode: "accept" | "reject" | "delay" }) {
  const [value, setValue] = useState("a"),
    [requests, setRequests] = useState<string[]>([])
  return (
    <section>
      <Tabs
        aria-label={mode}
        value={value}
        contentPlacement="bottom"
        onChange={(next) => {
          setRequests((old) => [...old, next])
          if (mode === "accept") setValue(next)
          if (mode === "delay") setTimeout(() => setValue(next), 100)
        }}
      >
        {cells()}
      </Tabs>
      <output data-testid={`${mode}-requests`}>{requests.join(",")}</output>
    </section>
  )
}
function RegressionFixture() {
  const [contrast, setContrast] = useState(false),
    [rtl, setRtl] = useState(true),
    [width, setWidth] = useState(460)
  const [reversed, setReversed] = useState(false),
    [disabled, setDisabled] = useState(false),
    [mounted, setMounted] = useState(true)
  const typography = { labelProps: { weight: "bold", variant: "footnote" } } as Partial<TabsProps>
  return (
    <Theme type="system">
      <IncreaseContrast level={contrast ? "on" : "auto"}>
        <main className="tabs-regression-fixture">
          <style>{`.tabs-regression-fixture{padding:24px;color-scheme:light dark;background:light-dark(#f7f7fb,#18181d);color:light-dark(#111,#eee);font-family:system-ui}.tabs-regression-fixture section{margin-block:24px}.tabs-resize-host .lq-tabs{width:100%}`}</style>
          <button type="button" onClick={() => setContrast(!contrast)}>
            Increase contrast
          </button>
          <button type="button" onClick={() => setRtl(!rtl)}>
            Toggle direction
          </button>
          <button type="button" onClick={() => setWidth(width === 460 ? 250 : 460)}>
            Resize host
          </button>
          <button type="button" onClick={() => setReversed(!reversed)}>
            Reverse items
          </button>
          <button type="button" onClick={() => setDisabled(!disabled)}>
            Toggle disabled
          </button>
          <button type="button" onClick={() => setMounted(!mounted)}>
            Toggle mount
          </button>
          <button type="button">Outside focus</button>
          <section data-testid="identity">
            <Tabs aria-label="Identity" contentPlacement="bottom">
              {cells(true, reversed)}
            </Tabs>
          </section>
          <Controlled mode="accept" />
          <Controlled mode="reject" />
          <Controlled mode="delay" />
          <section dir={rtl ? "rtl" : "ltr"} data-testid="rtl">
            <Tabs aria-label="Direction" contentPlacement="bottom">
              {cells()}
            </Tabs>
          </section>
          <section>
            <div className="tabs-resize-host" style={{ width, maxWidth: "100%" }}>
              <Tabs aria-label="Resize" defaultValue="c" contentPlacement="bottom">
                {cells()}
              </Tabs>
            </div>
          </section>
          <section>
            {mounted && (
              <Tabs aria-label="Interrupt" value="a" disabled={disabled} contentPlacement="bottom">
                {cells()}
              </Tabs>
            )}
          </section>
          <section>
            <Tabs aria-label="Preferences" contentPlacement="bottom">
              {cells()}
            </Tabs>
          </section>
          <section>
            <Tabs aria-label="Navigation" value="b">
              {["a", "b", "c"].map((v) => (
                <Tabs.Item key={v} value={v} href={`#route-${v}`} label={`Route ${v}`} icon={icon} />
              ))}
            </Tabs>
          </section>
          <section>
            <Tabs aria-label="Typography" {...typography} contentPlacement="bottom">
              {cells()}
            </Tabs>
          </section>
        </main>
      </IncreaseContrast>
    </Theme>
  )
}
const meta = {
  title: "Controls/Tabs regressions",
  component: RegressionFixture,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof RegressionFixture>
export default meta
export const All: StoryObj<typeof meta> = { render: () => <RegressionFixture /> }
