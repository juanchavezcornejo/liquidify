#!/usr/bin/env python3
"""CLI for isolated evidence and deterministic audit reports."""
import argparse
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

from capture import artifact, read_json, run, snapshot, unpack, verify, verify_artifact, write_json
from report import initialize, render, score, validate
from profiles import eligibility


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="command", required=True)
    p = subs.add_parser("snapshot")
    p.add_argument("--source", required=True)
    p.add_argument("--output", required=True)
    p = subs.add_parser("verify")
    p.add_argument("--snapshot", required=True)
    p.add_argument("--output")
    p = subs.add_parser("verify-artifact")
    p.add_argument("--identity", required=True)
    p.add_argument("--output")
    p = subs.add_parser("artifact")
    p.add_argument("--path", required=True)
    p.add_argument("--output")
    p = subs.add_parser("unpack")
    p.add_argument("--path", required=True)
    p.add_argument("--output", required=True)
    p = subs.add_parser("run")
    p.add_argument("--snapshot", required=True)
    p.add_argument("--id", required=True)
    p.add_argument("--timeout", type=int, default=300)
    p.add_argument("--input", action="append", default=[])
    p.add_argument("argv", nargs=argparse.REMAINDER)
    p = subs.add_parser("init")
    p.add_argument("component")
    p.add_argument("--output", required=True)
    p.add_argument("--profile", choices=("control", "input", "overlay", "collection"))
    p.add_argument("--environment", action="append", help="Actual environment identifier; repeat per required environment. Omission retains unresolved.")
    p = subs.add_parser("eligibility")
    p.add_argument("report")
    p.add_argument("--compare", action="append", default=[], help="Other report JSON; repeat to check one comparable group")
    for name in ("validate", "render", "score"):
        p = subs.add_parser(name)
        p.add_argument("report")
        if name == "render":
            p.add_argument("--output", required=True)
    args = parser.parse_args()
    try:
        if args.command == "snapshot":
            value = snapshot(args.source, args.output)
            value = {"snapshot": args.output, "sourceSha256": value["source"]["sha256"], "files": len(value["source"]["files"])}
        elif args.command in ("verify", "verify-artifact"):
            value = verify(args.snapshot) if args.command == "verify" else verify_artifact(args.identity)
            if args.output:
                write_json(args.output, value)
            if not value["verified"]:
                print(json.dumps(value, indent=2))
                return 1
        elif args.command == "artifact":
            value = artifact(args.path)
            if args.output:
                write_json(args.output, value)
        elif args.command == "unpack":
            value = unpack(args.path, args.output)
        elif args.command == "run":
            argv = args.argv[1:] if args.argv and args.argv[0] == "--" else args.argv
            value = run(args.snapshot, args.id, argv, args.timeout, args.input)
            print(json.dumps(value, indent=2))
            return 0 if value["exitCode"] == 0 and not value["timedOut"] and not value["error"] else 1
        elif args.command == "init":
            output = Path(args.output)
            if output.exists():
                raise ValueError("Refusing to overwrite an existing report")
            write_json(output, initialize(args.component, args.profile, args.environment))
            value = {"report": str(output), "status": "draft", "schemaVersion": 3}
        elif args.command == "eligibility":
            report = read_json(args.report)
            peers = [(read_json(path), Path(path).resolve().parent) for path in args.compare]
            value = eligibility(report, Path(args.report).resolve().parent, peers)
            print(json.dumps(value, indent=2))
            return 0 if value["eligible"] else 1
        else:
            report = read_json(args.report)
            errors = validate(report, Path(args.report).resolve().parent, verify_skill=not (args.command == "render" and report.get("schemaVersion", 1) < 3))
            if errors:
                print(json.dumps({"valid": False, "errors": errors}, indent=2))
                return 1
            if args.command == "render":
                if Path(args.output).resolve() == Path(args.report).resolve():
                    raise ValueError("Report output cannot overwrite JSON input")
                if Path(args.output).suffix.lower() in (".html", ".htm"):
                    from presentation import render_html
                    rendered = render_html(report)
                else:
                    rendered = render(report)
                Path(args.output).write_text(rendered)
                value = {"valid": True, "output": args.output}
            elif args.command == "score":
                value = {lens: score(report, lens) for lens in ("overall", "apple")}
            else:
                value = {"valid": True, "status": report["status"]}
        print(json.dumps(value, indent=2))
        return 0
    except (ValueError, OSError, KeyError) as exc:
        print(json.dumps({"error": str(exc)}), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
