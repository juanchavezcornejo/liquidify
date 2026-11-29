"""Content identities and external execution. No third-party dependencies."""
from __future__ import annotations

import hashlib
import json
import os
import signal
import shutil
import stat
import subprocess
import tarfile
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path


def now():
    return datetime.now(timezone.utc).isoformat()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def read_json(path):
    return json.loads(Path(path).read_text())


def within(path, root):
    return Path(path).resolve().is_relative_to(Path(root).resolve())


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], stderr=subprocess.PIPE)


def entry(root, rel):
    p = root / rel
    if not p.exists() and not p.is_symlink():
        return {"path": rel, "kind": "deleted"}
    mode = stat.S_IMODE(p.lstat().st_mode)
    if p.is_symlink():
        target = os.readlink(p)
        return {"path": rel, "kind": "symlink", "target": target, "mode": mode,
                "sha256": digest(os.fsencode(target))}
    if not p.is_file():
        raise ValueError(f"Unsupported file/submodule: {rel}; capture it explicitly")
    return {"path": rel, "kind": "file", "mode": mode, "sha256": digest(p.read_bytes())}


def identity(source):
    root = Path(source).resolve(strict=True)
    if Path(os.fsdecode(git(root, "rev-parse", "--show-toplevel")).strip()).resolve() != root:
        raise ValueError("source must be a repository root")
    paths = sorted(set(os.fsdecode(git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard")).split("\0")) - {""})
    entries = [entry(root, p) for p in paths]
    return {"root": str(root), "head": git(root, "rev-parse", "HEAD").decode().strip(),
            "files": entries, "sha256": digest(json.dumps(entries, sort_keys=True).encode()),
            "capturedAt": now(), "scope": "tracked and nonignored untracked; ignored inputs require separate artifact identity"}


def artifact(path):
    path = Path(path).resolve(strict=True)
    if path.is_file():
        return {"path": str(path), "kind": "file", "sha256": digest(path.read_bytes())}
    entries = []
    for p in sorted(path.rglob("*")):
        if p.is_symlink() and not within(p, path):
            raise ValueError(f"Artifact symlink escapes directory: {p}")
        if p.is_file() or p.is_symlink():
            entries.append(entry(path, p.relative_to(path).as_posix()))
    return {"path": str(path), "kind": "directory", "files": entries,
            "sha256": digest(json.dumps(entries, sort_keys=True).encode())}


def snapshot(source, output):
    source, output = Path(source).resolve(strict=True), Path(output).resolve()
    if within(output, source) or within(source, output):
        raise ValueError("Snapshot output must be external to source and its ancestors")
    if output.exists():
        raise ValueError("Snapshot output must not exist")
    before = identity(source)
    for e in before["files"]:
        if e["kind"] == "symlink":
            if Path(e["target"]).is_absolute() or not within(source / e["path"], source):
                raise ValueError(f"External/absolute symlink cannot be isolated: {e['path']}")
    dest = output / "source"
    dest.mkdir(parents=True)
    for e in before["files"]:
        if e["kind"] == "deleted":
            continue
        src, dst = source / e["path"], dest / e["path"]
        dst.parent.mkdir(parents=True, exist_ok=True)
        if e["kind"] == "symlink":
            dst.symlink_to(e["target"])
        else:
            shutil.copy2(src, dst)
    copied = [entry(dest, e["path"]) for e in before["files"]]
    if copied != before["files"] or identity(source)["sha256"] != before["sha256"]:
        raise ValueError(f"Source changed during capture; discard incomplete snapshot {output}")
    write_json(output / "snapshot.json", {"version": 1, "source": before, "copy": str(dest), "createdAt": now()})
    return read_json(output / "snapshot.json")


def verify(snapshot_dir):
    record = read_json(Path(snapshot_dir) / "snapshot.json")
    current = identity(record["source"]["root"])
    old = {f["path"]: f for f in record["source"]["files"]}
    new = {f["path"]: f for f in current["files"]}
    changes = sorted(p for p in old.keys() | new.keys() if old.get(p) != new.get(p))
    return {"verified": not changes and current["head"] == record["source"]["head"],
            "checkedAt": now(), "source": current["root"], "expectedSha256": record["source"]["sha256"],
            "actualSha256": current["sha256"], "expectedHead": record["source"]["head"], "actualHead": current["head"],
            "headUnchanged": current["head"] == record["source"]["head"], "changedPaths": changes}


def verify_artifact(manifest):
    original = read_json(manifest)
    current = artifact(original["path"])
    unchanged = original["sha256"] == current["sha256"]
    return {"verified": unchanged, "checkedAt": now(), "source": original["path"],
            "expectedSha256": original["sha256"], "actualSha256": current["sha256"],
            "headUnchanged": True, "changedPaths": [] if unchanged else [original["path"]],
            "kind": "artifact", "expectedHead": None, "actualHead": None}


def execute_process(argv, cwd, timeout, input=None, terminate_grace=1):
    """Capture bytes and stop the whole POSIX process group on timeout.

    File-backed output avoids waiting indefinitely for inherited pipe handles.
    Always kill the remaining group after TERM, even if its parent already exited.
    Deliberately detached sessions are outside this cleanup boundary.
    """
    if not argv or timeout <= 0:
        raise ValueError("Command and positive timeout required")
    result = {"exitCode": None, "timedOut": False, "error": None}
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        try:
            proc = subprocess.Popen(argv, cwd=cwd, stdin=subprocess.PIPE if input is not None else subprocess.DEVNULL,
                                    stdout=out, stderr=err, start_new_session=True)
            try:
                proc.communicate(input=input, timeout=timeout)
            except subprocess.TimeoutExpired:
                result.update(timedOut=True, error="timeout")
                try:
                    os.killpg(proc.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
                try:
                    proc.wait(timeout=terminate_grace)
                except subprocess.TimeoutExpired:
                    pass
                finally:
                    # The parent can exit while a TERM-resistant child survives.
                    try:
                        os.killpg(proc.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                    proc.communicate()
            result["exitCode"] = proc.returncode
        except OSError as exc:
            result["error"] = str(exc)
        out.seek(0)
        err.seek(0)
        result.update(stdout=out.read(), stderr=err.read())
    return result


def run(snapshot_dir, run_id, argv, timeout=300, inputs=()):
    base = Path(snapshot_dir).resolve(strict=True)
    record = read_json(base / "snapshot.json")
    cwd = (base / "source").resolve(strict=True)
    if record["copy"] != str(cwd) or not within(cwd, base):
        raise ValueError("Invalid snapshot copy")
    if not run_id or any(c not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_" for c in run_id):
        raise ValueError("Command ID must contain only letters, digits, hyphens and underscores")
    if not argv or timeout <= 0:
        raise ValueError("Command and positive timeout required")
    paths = {e["path"] for e in record["source"]["files"]}
    for rel in inputs:
        if Path(rel).is_absolute() or not within(cwd / rel, cwd):
            raise ValueError("Additional input must be inside the execution copy")
        paths.add(rel)
    def inputs_identity():
        entries = [entry(cwd, p) for p in sorted(paths)]
        return {"sha256": digest(json.dumps(entries, sort_keys=True).encode()), "files": entries}
    before = inputs_identity()
    dest = base / "evidence" / run_id
    dest.mkdir(parents=True, exist_ok=False)
    result = {"argv": argv, "cwd": str(cwd), "startedAt": now(), "timeoutSeconds": timeout,
              "capturedSourceSha256": record["source"]["sha256"], "inputSha256": before["sha256"],
              "inputScope": "captured source paths plus explicit --input paths; dependencies/artifacts need separate digests",
              "exitCode": None, "timedOut": False, "error": None}
    started = time.monotonic()
    execution = execute_process(argv, cwd, timeout)
    (dest / "stdout.txt").write_bytes(execution.pop("stdout"))
    (dest / "stderr.txt").write_bytes(execution.pop("stderr"))
    result.update(execution)
    result.update({"finishedAt": now(), "durationSeconds": time.monotonic() - started,
                   "stdoutSha256": digest((dest / "stdout.txt").read_bytes()),
                   "stderrSha256": digest((dest / "stderr.txt").read_bytes())})
    after = inputs_identity()
    result.update({"afterInputSha256": after["sha256"], "inputsUnchanged": before["sha256"] == after["sha256"]})
    write_json(dest / "inputs-before.json", before)
    write_json(dest / "inputs-after.json", after)
    write_json(dest / "command.json", result)
    return result


def unpack(path, output):
    output = Path(output).resolve()
    if output.exists():
        raise ValueError("Unpack destination must not exist")
    with tarfile.open(path, "r:gz") as archive:
        members = archive.getmembers()
        seen = set()
        for member in members:
            target = output / member.name
            if Path(member.name).is_absolute() or ".." in Path(member.name).parts or not within(target, output):
                raise ValueError("Archive traversal rejected")
            if not (member.isfile() or member.isdir()) or member.name in seen:
                raise ValueError("Archive link, special file or duplicate path rejected")
            seen.add(member.name)
        output.mkdir(parents=True)
        for member in members:
            target = output / member.name
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(member) as data:
                    target.write_bytes(data.read())
                target.chmod(member.mode & 0o777)
    return artifact(output)
