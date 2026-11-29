#!/usr/bin/env python3
"""Collect actual fixture build/test receipts before blind agent evaluation."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import sys
import time
from pathlib import Path

sys.dont_write_bytecode = True

from capture import artifact, digest, execute_process, now, read_json, write_json


def execute(root, name, argv, timeout=300):
    dest = root / "audit-evidence" / name
    dest.mkdir(parents=True, exist_ok=False)
    start = time.monotonic()
    result = {"argv": argv, "cwd": str(root), "startedAt": now(), "timeoutSeconds": timeout}
    execution = execute_process(argv, root, timeout)
    out, err = execution.pop("stdout"), execution.pop("stderr")
    result.update(execution)
    (dest / "stdout.txt").write_bytes(out)
    (dest / "stderr.txt").write_bytes(err)
    result.update(durationSeconds=time.monotonic()-start, finishedAt=now(), stdoutSha256=digest(out), stderrSha256=digest(err))
    write_json(dest / "command.json", result)
    return result


def collect(case):
    root, slug = Path(case["path"]), case["slug"]
    receipts = []
    if case["seeded"]:
        receipts.append(execute(root, "build", ["pnpm", "--filter", "@liquidify/react", "build"]))
    receipts.append(execute(root, "inspect", ["pnpm", "docs:inspect", case["component"]]))
    test = f"src/components/{slug}/{slug}.test.tsx" if slug != "table" else "src/components/table/audit-case.test.tsx"
    patterns = {"button": "native button form attributes|onPress|onClick", "text-field": "composition|clearLabel|label", "dialog": "labels the dialog|closed|title", "slider": "onEditingChanged", "table": "preserves caller cell"}
    receipts.append(execute(root, "unit", ["pnpm", "--filter", "@liquidify/react", "exec", "vitest", "run", test, "-t", patterns[slug], "--reporter=json"]))
    for check in ("api", "exports"):
        receipts.append(execute(root, check, ["pnpm", f"docs:check:{check}", slug, "--json"]))
    # A real Node import/render, not jsdom's renderToString with browser globals.
    render = f"import React from 'react'; import {{renderToString}} from 'react-dom/server'; import {{ {case['component']} }} from './dist/entries/{slug}.js'; console.log(renderToString(React.createElement({case['component']}, {{'aria-label':'Probe', title:'Probe', open:false, actions:[{{id:'close',label:'Close'}}]}})));"
    receipts.append(execute(root, "server", ["pnpm", "--filter", "@liquidify/react", "exec", "node", "--input-type=module", "-e", render]))
    if slug == "slider":
        probe = Path(__file__).resolve().parents[1] / "evals/probes/slider-theme.mjs"
        receipts.append(execute(root, "themes", ["node", str(probe), str(root)]))
    src = root / "packages/@liquidify/react/src"
    write_json(root / "audit-evidence/source-identity.json", artifact(src))
    if (root / "packages/@liquidify/react/dist").is_dir():
        write_json(root / "audit-evidence/artifact-identity.json", artifact(root / "packages/@liquidify/react/dist"))
    write_json(root / "audit-evidence/summary.json", {"component": case["component"], "receipts": receipts,
               "limits": ["Focused fixture probes only; not full component acceptance", "No real assistive-technology/device evidence", "Support matrix provisional"]})
    return {"id": case["id"], "component": case["component"], "exitCodes": [r["exitCode"] for r in receipts]}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", required=True)
    p.add_argument("--workers", type=int, default=2)
    a = p.parse_args()
    with ThreadPoolExecutor(max_workers=a.workers) as pool:
        for result in pool.map(collect, read_json(a.manifest)["cases"]):
            print(json.dumps(result), flush=True)
