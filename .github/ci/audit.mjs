import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export function report(text, code) {
  try {
    const { high, critical } = JSON.parse(text).metadata.vulnerabilities
    if ([0, 1].includes(code) && [high, critical].every((n) => Number.isInteger(n) && n >= 0)) {
      if (high + critical) return "::warning title=Dependency findings::" + high + " high, " + critical + " critical"
      if (!code) return "No high or critical advisories"
    }
  } catch {
    // Registry errors and unsupported response formats invalidate the scan.
  }
  return "::warning title=Dependency scanner unavailable::Invalid response or command failure (exit " + code + ")"
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const text = readFileSync(process.argv[2], "utf8")
  console.log(report(text, Number(process.argv[3])))
  console.log(JSON.stringify(text))
}
