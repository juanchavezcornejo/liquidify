#!/usr/bin/env node
/**
 * pull-refs.mjs — ingest a component's Apple ground-truth into the refs/
 * convention (C2 / retro F-12), so the visual-grade phase has ONE place to read.
 *
 * The convention (refs/ is gitignored — agent-private):
 *   refs/screens/<name>/<state>.png   Apple reference screenshots (ground truth)
 *   refs/video/<name>/*.{mov,mp4,m4v} screen-recordings of the real control
 *   refs/video/<name>/.frames/        frames extracted by video:frames
 *   refs/out/<name>/                  OUR rendered matrix (written by component:shots)
 *
 * Usage:
 *   pnpm refs:pull <name> [--dry-run] [--from <dir>]
 *
 * Moves ~/Desktop/<name>*.png  -> refs/screens/<name>/<state>.png
 * Moves ~/Desktop/<name>*.{mov,mp4,m4v} -> refs/video/<name>/
 * then runs `python3 scripts/video/extract_frames.py <name>` when clips landed.
 *
 * `<state>` is derived from the Desktop filename by stripping the leading
 * `<name>` token and any separators, lower-kebab-cased (e.g.
 * `Toggle On Pressed.png` -> `on-pressed.png`; a bare `toggle.png` -> `default.png`).
 */
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, renameSync } from "node:fs"
import { homedir } from "node:os"
import { basename, extname, join } from "node:path"

const SCREEN_EXT = new Set([".png"])
const VIDEO_EXT = new Set([".mov", ".mp4", ".m4v"])

function parseArgs(argv) {
  const args = { name: undefined, dryRun: false, from: join(homedir(), "Desktop") }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--dry-run") args.dryRun = true
    else if (a === "--from") args.from = argv[++i]
    else if (!a.startsWith("-") && !args.name) args.name = a
  }
  return args
}

/** `Toggle On Pressed.png` (name=toggle) -> `on-pressed.png`; `toggle.png` -> `default.png`. */
function stateName(file, name) {
  const stem = basename(file, extname(file))
  // Escape the name before using it as a regex — a component name is kebab-case
  // by convention, but never trust that a metachar can't slip in.
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const rest = stem
    .replace(new RegExp(`^${escaped}`, "i"), "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
  return `${rest || "default"}.png`
}

function matchesComponent(file, name) {
  return basename(file).toLowerCase().startsWith(name.toLowerCase())
}

function main() {
  const { name, dryRun, from } = parseArgs(process.argv.slice(2))
  if (!name) {
    console.error("usage: pnpm refs:pull <name> [--dry-run] [--from <dir>]")
    process.exit(1)
  }
  if (!existsSync(from)) {
    console.error(`source dir not found: ${from}`)
    process.exit(1)
  }

  const screensDir = join("refs", "screens", name)
  const videoDir = join("refs", "video", name)
  const entries = readdirSync(from)

  let movedScreens = 0
  let movedClips = 0
  // Dest filenames claimed THIS run, so two sources that normalise to the same
  // state (e.g. "Toggle On.png" and "toggle-on.png" both -> "on.png") never
  // silently clobber each other — the second is left in place with a warning
  // (never lose a reference asset, the pull-refs data-loss lesson).
  const claimed = new Set()

  for (const entry of entries) {
    if (!matchesComponent(entry, name)) continue
    const ext = extname(entry).toLowerCase()
    const src = join(from, entry)

    if (SCREEN_EXT.has(ext)) {
      const dest = join(screensDir, stateName(entry, name))
      if (claimed.has(dest)) {
        console.warn(`SKIP    ${entry}  ->  ${dest}  (collision — another file already maps here; left in ${from})`)
        continue
      }
      claimed.add(dest)
      console.log(`screen  ${entry}  ->  ${dest}`)
      if (!dryRun) {
        mkdirSync(screensDir, { recursive: true })
        renameSync(src, dest)
      }
      movedScreens++
    } else if (VIDEO_EXT.has(ext)) {
      const dest = join(videoDir, entry)
      console.log(`clip    ${entry}  ->  ${dest}`)
      if (!dryRun) {
        mkdirSync(videoDir, { recursive: true })
        renameSync(src, dest)
      }
      movedClips++
    }
  }

  console.log(`\n${dryRun ? "[dry-run] " : ""}moved ${movedScreens} screenshot(s), ${movedClips} clip(s).`)

  if (movedClips > 0 && !dryRun) {
    console.log(`extracting frames…`)
    execFileSync("python3", ["scripts/video/extract_frames.py", name], { stdio: "inherit" })
  } else if (movedClips > 0) {
    console.log(`[dry-run] would run: python3 scripts/video/extract_frames.py ${name}`)
  }

  if (movedScreens === 0 && movedClips === 0) {
    console.log(`Nothing matched "${name}*" in ${from}. Drop the reference assets there and re-run.`)
  }
}

main()
