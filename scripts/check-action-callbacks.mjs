import { readdir, readFile, realpath, stat } from "node:fs/promises"
import { dirname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const library = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const token = "onPress"
const pattern = /\b(?:onPress|closesOnPress)\b/g
const focusedTests = new Set([
  "packages/@liquidify/react/src/components/button/button.test.tsx",
  "packages/@liquidify/react/src/shared/button-interactions.test.tsx",
])
const guards = new Set(["scripts/check-action-callbacks.mjs", "scripts/check-action-callbacks.test.mjs"])
const excluded =
  /^(?:node_modules|\.git|\.cache|\.turbo|coverage|test-results|playwright-report)(?:\/|$)|(?:^|\/)(?:node_modules|\.vitest|\.tsbuild|\.next[^/]*)(?:\/|$)/
// Storybook's manager is copied third-party tooling, like installed dependencies.
const foreignTooling =
  /^(?:apps\/playground\/storybook-static|public\/(?:releases\/\d+\.\d+\.\d+\/)?playground)\/sb-manager\//
const executable =
  /(?:^|\/)(?:dist|build|vendor|component-documentation|storybook-static)(?:\/|$)|^public\/(?:releases\/\d+\.\d+\.\d+\/)?playground\//

function runtimeProblems(text, location) {
  // Source maps must attribute every retained identifier to Button's implementation.
  if (location.endsWith(".map")) {
    let map
    try {
      map = JSON.parse(text)
    } catch {
      return [`${location}: invalid source map`]
    }
    return (map.sourcesContent ?? []).flatMap((source, i) => {
      if (typeof source !== "string" || !/\b(?:onPress|closesOnPress)\b/.test(source)) return []
      const file = map.sources[i]?.replaceAll("\\", "/")
      const module = file?.match(
        /(?:^|\/)src\/(components\/button\/button(?:\.stories)?\.tsx|shared\/use-button-interactions\.ts)$/,
      )?.[1]
      return module
        ? inspectReferenceText(`packages/@liquidify/react/src/${module}`, source)
        : [`${location}: reference in unsupported source ${file}`]
    })
  }
  if (/(?:^|\/)dist\/documentation\/check-action-callbacks\.mjs$/.test(location)) return []
  const declaration = location.endsWith(".d.ts")
  const buttonDeclaration = /\/(?:components\/button\/button|shared\/use-button-interactions)\.d\.ts$/.test(location)
  // Match the state operations themselves, including bundler-renamed variables.
  // Replacing only matched identifiers keeps obsolete calls on the same minified
  // line visible; no generated bundle gets a file-wide exemption.
  if (!declaration) {
    // This focused story observes boolean held state; it does not use the old
    // action callback. Match only its observer expression, never the whole asset.
    if (/(?:^|\/)button\.stories(?:-[\w-]+)?\.js$/.test(location)) {
      text = text.replace(/\bonPress:([$\w]+)=>[$\w]+\(`press:\$\{\1\}`\)/g, (match) =>
        match.replace(pattern, "permittedStateApi"),
      )
    }
    const stateOperations = [
      /\blatest\.current\.onPress\?\.\(value\)/g,
      /\bonClick\s*,\s*onPress\s*,\s*onHover\b/g,
      /\buseButtonInteractions\d*\(\{\s*unavailable:\s*disabled\s*\|\|\s*loading,\s*onPress,\s*onHover\s*\}\)/g,
      /\bReflect\.deleteProperty\(\s*[$\w]+\s*,\s*"onPress"\s*\)/g,
      /\bonClick:[$\w]+,onPress:[$\w]+,onHover:[$\w]+/g,
      /\bunavailable:[$\w]+(?:\|\|[$\w]+)?,onPress:[$\w]+,onHover:[$\w]+/g,
      /\b([$\w]+)\.current\.pressed=([$\w]+),\1\.current\.updateListeners\?\.\(\),[$\w]+\.current\.onPress\?\.\(\2\)/g,
    ]
    for (const operation of stateOperations)
      text = text.replace(operation, (match) => match.replace(pattern, "permittedStateApi"))
  }
  return text.split("\n").flatMap((line, i) => {
    if (!/\b(?:onPress|closesOnPress)\b/.test(line)) return []
    const state = declaration
      ? buttonDeclaration &&
        (/^\s*(?:readonly )?onPress\?: \(pressed: boolean\) => void;?$/.test(line) ||
          /export declare (?:const|function) Button/.test(line))
      : false
    return state ? [] : [`${location}:${i + 1}: identifier outside Button's executable state API`]
  })
}

export function inspectReferenceText(file, text) {
  if (!/\b(?:onPress|closesOnPress)\b/.test(text)) return []
  if (guards.has(file) || focusedTests.has(file)) return []
  if (file === "packages/@liquidify/react/src/components/button/button.stories.tsx") {
    return text.split("\n").flatMap((line, i) =>
      /\b(?:onPress|closesOnPress)\b/.test(line) &&
      // biome-ignore lint/suspicious/noTemplateCurlyInString: match literal source code, not interpolation
      line.trim() !== "onPress: (pressed: boolean) => observe(`press:${pressed}`),"
        ? [`${file}:${i + 1}: reference outside the boolean state observer`]
        : [],
    )
  }
  if (
    file === "packages/@liquidify/react/src/components/button/button.tsx" ||
    file === "packages/@liquidify/react/src/shared/use-button-interactions.ts"
  ) {
    // Names in these two modules implement the sole supported state callback.
    const lines = text.split("\n")
    return lines.flatMap((line, i) =>
      /\b(?:onPress|closesOnPress)\b/.test(line) &&
      !/^\s*(?:readonly )?onPress\??(?::|,)|useButtonInteractions\(\{.*onPress|latest\.current\.onPress\?\.\(value\)|Reflect\.deleteProperty\(attributes, "onPress"\)/.test(
        line,
      )
        ? [`${file}:${i + 1}: identifier outside the state contract`]
        : [],
    )
  }
  if (file === ".generated/catalog.ts") {
    const start = text.indexOf("export const catalog = ") + "export const catalog = ".length
    const end = text.lastIndexOf(" as const satisfies ComponentCatalog")
    if (start < 23 || end < start) return [`${file}: unrecognized generated catalog format`]
    return inspectReferenceText(".generated/catalog.json", text.slice(start, end)).map((issue) =>
      issue.replace(".generated/catalog.json", file),
    )
  }
  if (/\.json$/.test(file)) {
    let data
    try {
      data = JSON.parse(text)
    } catch {
      return [`${file}: invalid JSON`]
    }
    const issues = []
    function walk(value, at = "", button = false, prop = false) {
      if (Array.isArray(value)) {
        value.forEach((item, i) => {
          walk(item, `${at}/${i}`, button, prop)
        })
        return
      }
      if (value && typeof value === "object") {
        button ||= value.slug === "button" || value.name === "Button"
        const state = button && value.name === token && /\/(?:props|properties)\/\d+$/.test(at)
        for (const [key, child] of Object.entries(value)) {
          const evidenceProp =
            button && key === token && /api-type-evidence\.json$/.test(file) && at === "/components/button"
          if (/\b(?:onPress|closesOnPress)\b/.test(key) && !evidenceProp)
            issues.push(`${file}${at}/${key}: obsolete key`)
          const isProp = prop || state || evidenceProp
          // Sandpack's virtual runtime files are executable dependency copies.
          if (
            (["lib/generated/sandpack-react.json", ".generated/component-templates/runtime.json"].includes(file) ||
              (/^content\/releases\/\d+\.\d+\.\d+\/data\.json$/.test(file) &&
                ["/examples/files", "/templateRuntime/files"].includes(at)) ||
              (/^public\/releases\/\d+\.\d+\.\d+\/examples\.json$/.test(file) && at === "/files")) &&
            key.endsWith(".js") &&
            typeof child === "string"
          ) {
            issues.push(...runtimeProblems(child, `${file}${at}/${key}`))
            continue
          }
          if (
            file === "packages/@liquidify/react/api-snapshot.json" &&
            key === "signature" &&
            typeof child === "string"
          ) {
            let stripped = child
            if (at === "/./button/Button" && value.kind === "value" && /^export declare const Button\b/.test(child))
              stripped = child.replace(/\bonClick,\s*onPress,\s*onHover\b/, "onClick, onHover")
            if (
              at === "/./button/ButtonProps" &&
              value.kind === "interface" &&
              /^export interface ButtonProps\b/.test(child)
            )
              stripped = child.replace(/\breadonly onPress\?: \(pressed: boolean\) => void;/, "")
            if (stripped !== child && !/\b(?:onPress|closesOnPress)\b/.test(stripped)) continue
          }
          if (button && key === "declaration" && value.name === "Button") continue
          if (
            file === ".generated/search-records.json" &&
            value.id === "component:button" &&
            key === "content" &&
            typeof child === "string" &&
            child.split(token).length === 2 &&
            /onPointerUpCapture onPress onProgress/.test(child)
          )
            continue
          walk(child, `${at}/${key}`, button || key === "button", isProp)
        }
      } else if (typeof value === "string" && /\b(?:onPress|closesOnPress)\b/.test(value)) {
        const apiMapping = button && at.endsWith("/react") && value === "`onPress`"
        if (!prop && !apiMapping)
          issues.push(`${file}${at}: reference outside the actual Button property documentation`)
      }
    }
    walk(data, "", file === "docs/components/button/documentation/template.json")
    return issues
  }
  if (executable.test(file) && /\.(?:[cm]?js|map|ts)$/.test(file)) return runtimeProblems(text, file)
  if (file === "tests/layout/component-template.spec.ts") {
    return text
      .split("\n")
      .flatMap((line, i) =>
        /\b(?:onPress|closesOnPress)\b/.test(line) && line.trim() !== 'await expect(region).toContainText("onPress")'
          ? [`${file}:${i + 1}: reference outside the actual property assertion`]
          : [],
      )
  }
  if (/\.mjs$/.test(file)) {
    // These are focused assertions against the actual Button prop contract.
    const lines = text.split("\n")
    return lines.flatMap((line, i) => {
      if (!/\b(?:onPress|closesOnPress)\b/.test(line)) return []
      if (
        file === "scripts/component-api.test.mjs" &&
        line.includes("button.props.find(prop => prop.name === 'onPress')")
      )
        return []
      if (
        file === "scripts/documentation/api-types.test.mjs" &&
        line.trim().replaceAll("'", '"').replace(/\s+/g, "").replace(/;$/, "") ===
          'for(constnameof["onClick","onPress"])assert.deepEqual(prop(name).displayTypes,["function"])'
      )
        return []
      return [`${file}:${i + 1}: reference outside the state contract checks`]
    })
  }
  return text.split("\n").flatMap((line, i) => {
    if (!/\b(?:onPress|closesOnPress)\b/.test(line)) return []
    const buttonPage =
      /(?:^|\/)button(?:\.mdx?|\/)/.test(file) ||
      /(?:^|\/)docs\/components\/button\.(?:es|fr|pt|zh|ja)\.mdx$/.test(file) ||
      file === "packages/@liquidify/react/src/components/button/spec.md"
    if (buttonPage && (/^\|\s*`onPress`\s*\|/.test(line) || /^\| Pressed-state observation \| `onPress` \|/.test(line)))
      return []
    return [`${file}:${i + 1}: reference outside the actual Button property documentation`]
  })
}

export async function auditReferences(root) {
  const issues = [],
    inventory = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name),
        file = relative(root, path).split("\\").join("/")
      if (excluded.test(file) || foreignTooling.test(file) || entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        await walk(path)
        continue
      }
      if (!/\.(?:[cm]?[jt]sx?|json|mdx?|html|svg|map|py|ya?ml)$/.test(file)) continue
      const text = await readFile(path, "utf8")
      if (!/\b(?:onPress|closesOnPress)\b/.test(text)) continue
      issues.push(...inspectReferenceText(file, text))
      inventory.push({ file, occurrences: [...text.matchAll(pattern)].length })
    }
  }
  await walk(root)
  return { root, issues, inventory }
}

if (
  process.argv[1] &&
  (await realpath(resolve(process.argv[1])).catch(() => null)) === fileURLToPath(import.meta.url)
) {
  const site = resolve(library, "../liquidify-page")
  const roots = process.argv.includes("--website-only") ? [process.cwd()] : [library]
  if (
    !process.argv.includes("--website-only") &&
    !process.argv.includes("--library-only") &&
    (await stat(resolve(site, "package.json")).catch(() => null))
  )
    roots.push(site)
  const results = await Promise.all(roots.map(auditReferences))
  if (process.argv.includes("--json")) console.log(JSON.stringify(results, null, 2))
  else
    for (const result of results) {
      console.log(`${result.root}: ${result.inventory.length} files retain permitted state/API/runtime references`)
      for (const issue of result.issues) console.error(issue)
    }
  if (results.some((result) => result.issues.length)) process.exitCode = 1
}
