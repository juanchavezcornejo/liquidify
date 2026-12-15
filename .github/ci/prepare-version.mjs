// Only run from a clean release branch. No publishing or Git writes.
import { readFileSync, writeFileSync, unlinkSync, lstatSync } from "node:fs"
import { bump, git, intent, manifests, note } from "./impact.mjs"
if (git("status", "--porcelain")) throw Error("Start with a clean checkout.")
const packages = manifests()
const notes = git("ls-files", "-z", ".changeset")
  .split("\0")
  .filter((p) => note.test(p))
function read(file) {
  if (!lstatSync(file).isFile()) throw Error("Expected regular file " + file)
  return readFileSync(file, "utf8")
}
const { tier } = intent(notes.map(read), packages)
const files = Object.values(packages)
const versions = new Set(files.map((file) => JSON.parse(read(file)).version))
if (versions.size !== 1) throw Error("Expected coordinated versions.")
const next = bump([...versions][0], tier)
const changes = files.map((file) => {
  const content = read(file).replace(
    /^(\s*"version"\s*:\s*)"[^"]+"/m,
    (_, prefix) => prefix + '"' + next + '"',
  )
  if (JSON.parse(content).version !== next) throw Error("Unable to update " + file)
  return [file, content]
})
console.log("Coordinated " + tier + " release " + next + " for " + Object.keys(packages).join(", "))
if (process.argv[2] === "--apply") {
  for (const [file, content] of changes) writeFileSync(file, content)
  for (const file of notes) unlinkSync(file)
} else console.log("Dry run. Use --apply to update manifests and consume " + notes.length + " Changesets.")
