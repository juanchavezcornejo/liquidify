import { StrictMode, useCallback, useEffect, useId, useState } from "react"
import { createPortal } from "react-dom"
import { Dialog, Theme, type ThemeScheme, useThemeContext } from "@liquidify/react"
import { GlassPrimitive, IncreaseContrast, LiquidTokenProvider, useThemeContext as useGlassTheme } from "@liquidify/glass"

function Context({ id }: { id: string }) {
  const theme = useThemeContext()
  return <output data-testid={id} data-shared={theme === useGlassTheme()}>{theme?.type ?? "none"}</output>
}
function Draft({ id, onMount, onCleanup }: { id: string; onMount: () => void; onCleanup: () => void }) {
  const [draft, setDraft] = useState("seed")
  const input = useId()
  useEffect(() => { onMount(); return onCleanup }, [onMount, onCleanup])
  return <label htmlFor={input}>{id}<input id={input} data-testid={id} value={draft} onChange={event => setDraft(event.target.value)} /></label>
}
function CustomPortal() {
  const theme = useThemeContext()
  const [open, setOpen] = useState(false)
  return <><button type="button" onClick={() => setOpen(value => !value)}>Toggle custom portal</button>
    {open && createPortal(<Theme type={theme?.type ?? "system"}><section data-testid="custom-portal" className="theme-test-panel"><Context id="custom-context" /></section></Theme>, document.body)}
  </>
}
export function ThemeConsumer() {
  const [type, setType] = useState<ThemeScheme>("light"), [visible, setVisible] = useState(true)
  const [reverse, setReverse] = useState(false), [later, setLater] = useState(false)
  const [open, setOpen] = useState(false), [contrast, setContrast] = useState(false)
  const [draft, setDraft] = useState("parent seed"), [mounts, setMounts] = useState(0), [cleanups, setCleanups] = useState(0)
  const onMount = useCallback(() => setMounts(value => value + 1), [])
  const onCleanup = useCallback(() => setCleanups(value => value + 1), [])
  useEffect(() => {
    window.themeTest = { setType, setVisible, setReverse, setOpen, setContrast, reveal: () => Promise.resolve().then(() => setLater(true)) }
    return () => { delete window.themeTest }
  }, [])
  return <main><h1>Theme packed regression</h1>
    <Context id="outside" /><span className="lq-glass" data-testid="unscoped">No provider text</span>
    <Theme><span data-testid="explicit-default" className="theme-test-panel">Explicit default</span></Theme>
    <Theme type="system"><span data-testid="system-text">System text</span><Context id="system-context" /></Theme>
    <output data-testid="mounts">{mounts}</output><output data-testid="cleanups">{cleanups}</output>
    <button type="button" onClick={() => setType(value => value === "light" ? "dark" : "light")}>Switch scheme</button>
    <button type="button" onClick={() => setVisible(value => !value)}>Toggle scope</button>
    {visible && <Theme type={type}><IncreaseContrast level={contrast ? "on" : "auto"}>
      <section data-testid="scope" className="theme-test-panel">
        <Context id="current" /><label>Caller draft<input data-testid="caller-draft" value={draft} onChange={event => setDraft(event.target.value)} /></label>
        <span data-testid="text">A long mixed-direction label — العربية Français Español — wraps to the available width.</span>
        <GlassPrimitive data-testid="contrast-surface" material="frosted">Glass appearance peer</GlassPrimitive>
        {(reverse ? ["second", "first"] : ["first", "second"]).map(id => <Theme key={id} type={type}><Draft id={id} onMount={onMount} onCleanup={onCleanup} /></Theme>)}
        {later && <Context id="later" />}
        <Theme type="dark"><section data-testid="nested-dark" className="theme-test-panel"><Context id="nested-context" /><Theme type="light"><span data-testid="nested-light" className="theme-test-panel">Inner light</span></Theme></section></Theme>
        <LiquidTokenProvider tokens={{ "--lq-color-label-primary-light": "#123456", "--lq-color-label-primary-dark": "#fedcba" }}><Theme type={type}><span data-testid="custom-token">Custom tokens</span></Theme></LiquidTokenProvider>
        <button type="button" onClick={() => setOpen(true)}>Open Theme dialog</button><CustomPortal />
        <Dialog title="Theme dialog" open={open} onOpenChange={setOpen} actions={[{ id: "close", label: "Close Theme dialog", role: "cancel" }]}>
          <label>Portal draft<input data-testid="portal-draft" defaultValue="portal seed" /></label><Context id="dialog-context" />
        </Dialog>
      </section>
    </IncreaseContrast></Theme>}
  </main>
}
export default function StrictThemeConsumer() { return <StrictMode><ThemeConsumer /></StrictMode> }
declare global {
  interface Window {
    themeTest?: { setType: (value: ThemeScheme) => void; setVisible: (value: boolean) => void; setReverse: (value: boolean) => void; setOpen: (value: boolean) => void; setContrast: (value: boolean) => void; reveal: () => Promise<void> }
    themeHydrationErrors?: string[]
  }
}
