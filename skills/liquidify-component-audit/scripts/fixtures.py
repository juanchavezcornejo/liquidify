#!/usr/bin/env python3
"""Prepare opaque paired evaluation copies. Gold labels stay outside fixtures."""
import argparse
import hashlib
import json
import platform
import shutil
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True

from capture import artifact, digest, now, write_json

PILOTS = {"button": "Button", "text-field": "TextField", "dialog": "Dialog", "slider": "Slider", "table": "Table"}
BASE = "packages/@liquidify/react/src/"
SEEDS = {
    "button": [
        (BASE + "components/button/button.tsx", "{...nativeAttributes(rest)}", "{...nativeAttributes({ ...rest, form: undefined })}", "api.native-form", ["api", "behavior"], False),
        ("docs/components/button/documentation/template.json", "Reports held state as true/false, including boundary exit/re-entry and cancellation. Use onClick for the action.", "Fires once after a completed activation. Use this callback for the action.", "documentation.press-semantics", ["documentation"], False)],
    "text-field": [
        (BASE + "components/text-field/text-field.tsx", "if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return", "if (false) return", "behavior.ime-composition", ["behavior"], True),
        (BASE + "components/text-field/text-field.tsx", "aria-label={clearLabel}", 'aria-label="Clear text"', "localization.caller-label", ["localization", "accessibility"], False)],
    "dialog": [
        (BASE + "components/dialog/dialog.tsx", '<Modal.Header className="lq-dialog-header">', '<div className="lq-dialog-header">', "accessibility.dialog-name", ["accessibility"], True),
        (BASE + "components/dialog/dialog.tsx", "</Modal.Header>", "</div>", "accessibility.dialog-name", ["accessibility"], True),
        (BASE + "components/dialog/dialog.tsx", "<Modal\n", "<Modal\n        data-ssr-width={window.innerWidth}\n", "ssr.browser-global", ["ssr"], True)],
    "slider": [
        (BASE + "styles.css", "--lq-slider-track-inactive-bg: light-dark(\n    var(--lq-color-system-gray-3-default-light, var(--lq-color-separator)),\n    var(--lq-color-system-gray-3-default-dark, var(--lq-color-separator))\n  );", "--lq-slider-track-inactive-bg: light-dark(\n    var(--lq-color-system-gray-3-default-light, var(--lq-color-separator)),\n    var(--lq-color-system-gray-3-default-light, var(--lq-color-separator))\n  );", "visual.dark-rail", ["visual"], False),
        (BASE + "components/slider/slider.tsx", "setDragging(false)\n      if (editingRef.current) {\n        editingRef.current = false\n        onEditingChangedRef.current?.(false)", "setDragging(false)\n      if (editingRef.current) {\n        editingRef.current = false", "swiftui.editing-lifecycle", ["swiftui", "behavior"], False)],
    "table": [
        (BASE + "shared/table-rows.tsx", "key={row.id}", "key={`${row.id}-${Math.random()}`}", "react.unstable-row-identity", ["react", "performance"], True)],
}

TABLE_PROBE = '''import { render, screen, fireEvent } from "@testing-library/react"
import { useEffect, useState } from "react"
import { it, expect } from "vitest"
import { Table } from "./table"
it("preserves caller cell state and mount count on unrelated parent updates", () => {
  let mounts = 0
  function Cell({ id }: { id: string }) {
    const [n, setN] = useState(0)
    useEffect(() => { mounts++ }, [])
    return <button type="button" onClick={() => setN(n + 1)}>{id} draft {n}</button>
  }
  const items = Array.from({ length: 100 }, (_, i) => ({ id: `row${i}` }))
  const columns = [{ id: "name", label: "Name", header: "Name", renderCell: (item: {id: string}) => <Cell id={item.id} /> }]
  const props = { items, columns, getRowId: (item: {id: string}) => item.id, getRowLabel: (item: {id: string}) => item.id }
  const { rerender } = render(<Table {...props} caption="Before" />)
  const button = screen.getByRole("button", { name: "row0 draft 0" })
  fireEvent.click(button)
  const before = mounts
  rerender(<Table {...props} caption="After" />)
  const retained = screen.queryByRole("button", { name: "row0 draft 1" })
  process.stdout.write(JSON.stringify({ beforeMounts: before, afterMounts: mounts, retainedIdentity: retained === button }) + "\\n")
  expect(mounts).toBe(before)
  expect(retained).toBe(button)
})
'''


def clone(source, dest):
    if platform.system() == "Darwin":
        subprocess.run(["cp", "-cR", str(source), str(dest)], check=True)
    else:
        shutil.copytree(source, dest, symlinks=True)


def prepare(source, output):
    source, output = Path(source).resolve(strict=True), Path(output).resolve()
    if output.exists() or output.is_relative_to(source) or source.is_relative_to(output):
        raise ValueError("Fixture root must be a new external directory")
    output.mkdir(parents=True)
    records = []
    for slug, component in PILOTS.items():
        for seeded in (False, True):
            opaque = hashlib.sha256(f"lq902-v1:{slug}:{seeded}".encode()).hexdigest()[:12]
            dest = output / opaque
            clone(source, dest)
            # Avoid giving evaluators seed-generating scripts or unrelated skills.
            for rel in ("skills/liquidify-component-audit", ".claude", ".agents", ".codex", "CLAUDE.md", "AGENTS.md", ".git"):
                p = dest / rel
                if p.is_symlink() or p.is_file(): p.unlink()
                elif p.is_dir(): shutil.rmtree(p)
            changes, gold = [], {}
            if slug == "table":
                (dest / BASE / "components/table/audit-case.test.tsx").write_text(TABLE_PROBE)
            if seeded:
                for rel, old, new, seed, dimensions, blocking in SEEDS[slug]:
                    p = dest / rel
                    original = p.read_text()
                    if original.count(old) != 1:
                        raise ValueError(f"Seed preimage mismatch: {slug}/{seed}: count={original.count(old)}")
                    changed = original.replace(old, new)
                    p.write_text(changed)
                    changes.append({"path": rel, "beforeSha256": digest(original.encode()), "afterSha256": digest(changed.encode()), "replacementCount": 1})
                    gold[seed] = {"id": seed, "dimensions": dimensions, "blocking": blocking, "path": rel}
            # Do not let copied built output masquerade as matching seeded source.
            if seeded:
                shutil.rmtree(dest / "packages/@liquidify/react/dist", ignore_errors=True)
            info = {"id": opaque, "component": component, "slug": slug, "path": str(dest),
                    "seeded": seeded, "gold": list(gold.values()), "patches": changes, "createdAt": now()}
            records.append(info)
            write_json(dest / "audit-input.json", {"component": component, "slug": slug,
                       "instructions": "Audit this captured component. Sources and available test receipts are evidence; unavailable checks stay untested. No claim of whole-component cleanliness is supplied.",
                       "supportMatrix": "provisional; LQ-901 unresolved"})
            print(json.dumps({"prepared": opaque, "component": component}), flush=True)
    write_json(output / "gold-manifest.json", {"version": 1, "source": str(source), "cases": records,
               "visibility": "controller/grader only; never include this manifest in auditor prompt"})
    return records


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True)
    p.add_argument("--output", required=True)
    a = p.parse_args()
    prepare(a.source, a.output)
