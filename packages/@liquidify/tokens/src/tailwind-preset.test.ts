import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { liquidifyPreset } from "./tailwind-preset"

const REPO_ROOT = resolve(__dirname, "../../../..")

describe("Tailwind preset (LQ-526)", () => {
  const { colors, spacing, borderRadius, fontFamily, fontSize } = liquidifyPreset.theme.extend

  it("maps colour keys to --lq-color-* CSS vars", () => {
    expect(colors["fg-primary"]).toBe("var(--lq-color-fg-primary)")
    expect(colors["bg-primary"]).toBe("var(--lq-color-bg-primary)")
    expect(colors.accent).toBe("var(--lq-color-accent)")
  })

  it("exposes the theme-aware label colour via light-dark()", () => {
    expect(colors.label).toContain("light-dark(")
    expect(colors.label).toContain("var(--lq-color-label-primary-light)")
    expect(colors.label).toContain("var(--lq-color-label-primary-dark)")
  })

  it("maps fontFamily.sans and the font-size scale to tokens", () => {
    expect(fontFamily.sans).toBe("var(--lq-font-family-sans)")
    expect(fontSize.body).toBe("var(--lq-font-size-body)")
  })

  it("maps the spacing and radius scales to tokens", () => {
    expect(spacing["4"]).toBe("var(--lq-space-4)")
    expect(Object.values(spacing).every((v) => v.startsWith("var(--lq-space-"))).toBe(true)
    expect(borderRadius.pill).toBe("var(--lq-radius-pill)")
  })

  it("is Tailwind-neutral — a plain JSON-serialisable object (no plugins/functions/imports)", () => {
    expect(JSON.parse(JSON.stringify(liquidifyPreset))).toEqual(liquidifyPreset)
  })
})

describe("Starter template (LQ-526)", () => {
  const dir = resolve(REPO_ROOT, "templates/liquidify-starter")

  it("ships a package.json depending on @liquidify/react", () => {
    const pkgPath = resolve(dir, "package.json")
    expect(existsSync(pkgPath)).toBe(true)
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"))
    expect(pkg.dependencies?.["@liquidify/react"]).toBeDefined()
  })

  it("App renders a Button from @liquidify/react", () => {
    const app = readFileSync(resolve(dir, "src/App.tsx"), "utf8")
    expect(app).toContain("@liquidify/react")
    expect(app).toContain("Button")
  })

  it("README documents StackBlitz + CodeSandbox", () => {
    const readme = readFileSync(resolve(dir, "README.md"), "utf8").toLowerCase()
    expect(readme).toContain("stackblitz")
    expect(readme).toContain("codesandbox")
  })
})
