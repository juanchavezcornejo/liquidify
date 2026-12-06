"""Install production tarballs into standalone consumer fixtures and retain evidence."""
import argparse
import base64
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PACKAGES = ("tokens", "motion", "glass", "react", "mcp")
VERSIONS = {
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "next": "15.5.29",
    "vite": "6.4.6",
    "shiki": "4.6.0",
}
EXTRAS = {"runtime": [], "vite": ["vite"], "next": ["next"], "tooling": ["shiki", "next", "vite"]}


def run(command, directory, log):
    with log.open("a") as stream:
        print("$", *command, file=stream, flush=True)
        result = subprocess.run(
            command, cwd=directory, stdout=stream, stderr=subprocess.STDOUT,
            env={**os.environ, "NEXT_TELEMETRY_DISABLED": "1"},
        )
    if result.returncode:
        tail = "\n".join(log.read_text(errors="replace").splitlines()[-35:])
        raise SystemExit(f"Failed in {directory}. Full log: {log}\n{tail}")


def write(path, data):
    path.write_text(json.dumps(data, indent=2) + "\n")


def vite_lock(packs):
    """Attach fresh local packages to the locked cross-platform npm graph."""
    lock = json.loads((HERE / "packed-vite-lock.json").read_text())
    for name, path in packs.items():
        if name == "mcp":
            continue
        with tarfile.open(path) as archive:
            package = json.load(archive.extractfile("package/package.json"))
        if package["name"] != f"@liquidify/{name}":
            raise ValueError(f"Unexpected package in {path}: {package['name']}")
        fields = ("version", "license", "dependencies", "peerDependencies",
                  "optionalDependencies", "peerDependenciesMeta", "engines", "bin")
        item = {field: package[field] for field in fields if field in package}
        digest = hashlib.sha512(path.read_bytes()).digest()
        item["integrity"] = "sha512-" + base64.b64encode(digest).decode("ascii")
        item["resolved"] = f"file:vendor/{name}.tgz"
        lock["packages"]["node_modules/" + package["name"]] = item
    return lock


def setup(out, packs, selected, lock_from, enforce_budget):
    for mode in selected:
        dest = out / mode
        dest.mkdir(parents=True, exist_ok=False)
        names = PACKAGES if mode == "tooling" else PACKAGES[:-1]
        vendor = dest / "vendor"
        vendor.mkdir()
        deps = {}
        for name in names:
            local = vendor / f"{name}.tgz"
            shutil.copyfile(packs[name], local)
            deps[f"@liquidify/{name}"] = "file:./vendor/" + local.name
        for name in ["react", "react-dom", *EXTRAS[mode]]:
            deps[name] = VERSIONS[name]
        write(dest / "package.json", {"private": True, "type": "module", "dependencies": deps})
        if mode == "vite" and enforce_budget:
            write(dest / "package-lock.json", vite_lock(packs))
            run(["npm", "ci", "--prefer-offline", "--no-audit", "--no-fund"], dest, dest / "install.log")
            continue
        if lock_from:
            prior = json.loads((lock_from / mode / "package-lock.json").read_text())
            # Keep the frozen external resolution. Re-resolve only the new local tarballs.
            for name in names:
                prior["packages"].pop("node_modules/@liquidify/" + name, None)
            write(dest / "package-lock.json", prior)
        run(["npm", "install", "--prefer-offline", "--no-audit", "--no-fund"], dest, dest / "install.log")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tarballs", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--step", choices=["install", "measure", "all"], default="all")
    parser.add_argument("--budgets", type=Path)
    parser.add_argument("--fixture", choices=EXTRAS)
    parser.add_argument("--lock-from", type=Path, help="Seed npm from a prior run's fixture lockfiles")
    args = parser.parse_args()
    modes = [args.fixture] if args.fixture else list(EXTRAS)
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if args.step in ("install", "all"):
        if any((out / mode).exists() for mode in modes) or (out / "packs.json").exists():
            parser.error(f"use a fresh output directory for installation: {out}")
        packs = {}
        for name in PACKAGES if "tooling" in modes else PACKAGES[:-1]:
            candidates = list(args.tarballs.glob(f"liquidify-{name}-*.tgz"))
            if len(candidates) != 1:
                parser.error(f"expected exactly one {name} tarball in {args.tarballs}: {candidates}")
            packs[name] = candidates[0]
        inventory = {}
        for name, path in packs.items():
            with tarfile.open(path) as archive:
                files = {item.name: item.size for item in archive.getmembers() if item.isfile()}
            inventory[name] = {
                "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                "packed": path.stat().st_size,
                "files": files,
                "unpacked": sum(files.values()),
            }
        write(out / "packs.json", inventory)
        setup(out, packs, modes, args.lock_from, args.budgets is not None)
    if args.step in ("measure", "all"):
        for mode in modes:
            dest = out / mode
            script = dest / "measure.mjs"
            shutil.copyfile(HERE / f"packed-{mode}.mjs", script)
            shutil.copyfile(HERE / "packed-metrics.mjs", dest / "metrics.mjs")
            if mode == "tooling":
                shutil.copyfile(HERE / "packed-next.mjs", dest / "next-probe.mjs")
            command = ["node", script.name]
            if args.budgets and mode == "vite":
                command.extend(["--budgets", str(args.budgets.resolve())])
            run(command, dest, dest / "measure.log")


if __name__ == "__main__":
    main()
