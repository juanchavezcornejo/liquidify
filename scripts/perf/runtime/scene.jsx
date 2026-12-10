import { Profiler, useState } from "react"
import { createRoot } from "react-dom/client"
import { flushSync, createPortal } from "react-dom"
import {
  Backdrop,
  GlassPrimitive,
  Material,
  deriveRenderMode,
  readGovernorSignals,
  createWarpController,
  getSharedScheduler,
} from "@liquidify/glass"
import { Button, Dialog, List } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/glass/material-tokens.css"

const app = document.querySelector("#app")
const style = document.createElement("style")
style.textContent = `body{margin:0;font:14px system-ui}#scroll{height:400px;overflow:auto}.grid{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;padding:3px;background:repeating-linear-gradient(45deg,#704ada 0 20px,#aadad1 20px 40px)}.cell{box-sizing:border-box;border-radius:8px;height:65px;display:grid;place-items:center}.control{background:#ddd}#change{position:fixed;bottom:10px;right:10px;z-index:99}`
document.head.append(style)
const actions = [{ id: "close", role: "cancel", label: "Close" }]
const profiles = []
const recordRender = (id, phase, actualDuration, baseDuration, startTime, commitTime) =>
  profiles.push({ id, phase, actualDuration, startTime, commitTime })
let root
let effects
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
const settle = async () => {
  await nextFrame()
  await nextFrame()
}

function Scene({ kind, revision }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(0)
  const count = kind === "collection" ? 200 : 64
  let content
  if (kind === "collection") {
    content = (
      <List>
        <List.Section>
          {Array.from({ length: count }, (_, i) => (
            <List.Item key={i} label={`Row ${i} v${revision}`} />
          ))}
        </List.Section>
      </List>
    )
  } else if (kind === "overlay") {
    content = (
      <>
        <Button id="open" aria-label="Open" onClick={() => setOpen(true)}>
          Open
        </Button>
        <Dialog title="Example" open={open} onOpenChange={setOpen} actions={actions} />
      </>
    )
  } else {
    const Cell = kind === "glass" ? GlassPrimitive : "div"
    content = (
      <div className="grid">
        {Array.from({ length: count }, (_, i) => (
          <Cell key={i} className={kind === "glass" ? "cell" : "cell control"}>
            {i + revision}
          </Cell>
        ))}
      </div>
    )
  }
  return (
    <Material>
      <Backdrop type="high">
        <div id="scroll">{content}</div>
        <Button id="change" aria-label="Count" onClick={() => setValue((n) => n + 1)}>
          {String(value)}
        </Button>
      </Backdrop>
    </Material>
  )
}

function render(kind, revision) {
  flushSync(() =>
    root.render(
      <Profiler id={kind} onRender={recordRender}>
        <Scene kind={kind} revision={revision} />
      </Profiler>,
    ),
  )
}
window.bench = {
  profiles,
  settle,
  nativeRoot(withPortal) {
    const r = createRoot(app)
    flushSync(() =>
      r.render(
        <>
          <button id="native">Native</button>
          {withPortal && createPortal(<div>Body portal</div>, document.body)}
        </>,
      ),
    )
    r.unmount()
  },
  mount(kind) {
    root = createRoot(app)
    render(kind, 0)
  },
  update(kind, revision) {
    render(kind, revision)
  },
  unmount() {
    root.unmount()
    root = undefined
  },
  async scroll() {
    const box = document.querySelector("#scroll")
    const stamps = []
    for (let i = 0; i < 8; i++) {
      stamps.push(await nextFrame())
      if (box.firstElementChild?.className === "grid") box.firstElementChild.style.backgroundPositionX = i * 7 + "px"
      box.scrollTop = ((box.scrollHeight - box.clientHeight) * i) / 7
    }
    return { frameMs: stamps.slice(1).map((t, i) => t - stamps[i]), scrollTop: box.scrollTop }
  },
  async warpStress() {
    const cells = [...document.querySelectorAll(".cell.lq-glass")]
    const scheduler = getSharedScheduler()
    const controllers = cells.map((el) => createWarpController({ el, shape: "rect", scheduler, backdrop: "high" }))
    const stamps = []
    let peak = 0
    try {
      for (let i = 0; i < 20; i++) {
        stamps.push(await nextFrame())
        if (i % 5 === 0) {
          for (const c of controllers) c.setTarget(i % 10 === 0 ? 60 : 44)
          peak = Math.max(peak, document.querySelectorAll('filter[id^="lq-glass-warp-"]').length)
        }
        document.querySelector(".grid").style.backgroundPositionX = i * 7 + "px"
      }
    } finally {
      for (const c of controllers) c.stop()
    }
    return {
      peak,
      remaining: document.querySelectorAll('filter[id^="lq-glass-warp-"]').length,
      frames: stamps.slice(1).map((t, i) => t - stamps[i]),
    }
  },
  startWarp(el) {
    const warp = createWarpController({ el, shape: "rect", scheduler: getSharedScheduler(), backdrop: "high" })
    warp.setTarget(60)
    return warp
  },
  fallback() {
    const el = document.querySelector(".cell")
    const signals = readGovernorSignals()
    effects = createWarpController({ el, shape: "rect", scheduler: getSharedScheduler(), backdrop: "high" })
    effects.setTarget(60)
    const observed = {
      signals,
      mode: deriveRenderMode("high", signals),
      privateWarp: el.style.getPropertyValue("--lq-glass-filter") !== "",
      backdrop: getComputedStyle(el).backdropFilter,
      material: el.dataset.glassMaterial,
    }
    effects.stop()
    effects = undefined
    return observed
  },
}
