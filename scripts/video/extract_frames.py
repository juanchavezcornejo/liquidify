#!/usr/bin/env python3
"""Extract study frames from reference screen-recordings for /view-video.

Reads every clip in ``refs/video/<component>/`` (any ``*.mov``/``*.mp4``/
``*.m4v``, descriptively named — no filename convention), and writes:

    refs/video/<component>/.frames/<clip-stem>/i0001.png …   # fixed-interval
    refs/video/<component>/.frames/<clip-stem>/s0001.png …   # scene-change
    refs/video/<component>/.frames/manifest.json             # frame -> {clip,t_ms,kind}

Two ffmpeg passes per clip: a fixed-interval sample (default 4 fps) for an even
timeline, and a scene-change pass (default threshold 0.3) that lands on
transitions. Timestamps come from ffmpeg's ``showinfo`` ``pts_time``. Results
are cached on the source ``(mtime_ns, size)`` so re-running is a no-op until a
clip changes.

Usage:
    python3 scripts/video/extract_frames.py <component> [--fps 4] [--scene 0.3] [--force]
    pnpm video:frames <component>
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

CLIP_EXTS = {".mov", ".mp4", ".m4v"}
PTS_RE = re.compile(r"pts_time:([0-9]+(?:\.[0-9]+)?)")


def _ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe is None:
        sys.exit("ffmpeg not found on PATH — `brew install ffmpeg` (or equivalent).")
    return exe


def _clips(video_dir: Path) -> list[Path]:
    return sorted(
        p
        for p in video_dir.iterdir()
        if p.is_file() and p.suffix.lower() in CLIP_EXTS
    )


def _cache_key(clip: Path) -> dict[str, int]:
    st = clip.stat()
    return {"mtime_ns": st.st_mtime_ns, "size": st.st_size}


def _run_pass(ffmpeg: str, clip: Path, out_dir: Path, prefix: str, vf: str) -> list[dict]:
    """Run one ffmpeg pass, return [{file, t_ms, kind}] in output order."""
    pattern = str(out_dir / f"{prefix}%04d.png")
    proc = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(clip), "-vf", f"{vf},showinfo", "-vsync", "vfr", pattern],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        sys.stderr.write(f"[extract_frames] ffmpeg failed on {clip.name} ({prefix}):\n{proc.stderr[-500:]}\n")
        return []
    times = [float(m) for m in PTS_RE.findall(proc.stderr)]
    frames = sorted(out_dir.glob(f"{prefix}*.png"))
    kind = "interval" if prefix == "i" else "scene"
    out: list[dict] = []
    for idx, frame in enumerate(frames):
        t_ms = round(times[idx] * 1000) if idx < len(times) else None
        out.append({"file": frame.name, "t_ms": t_ms, "kind": kind})
    return out


def _process_clip(ffmpeg: str, clip: Path, frames_root: Path, fps: float, scene: float, force: bool) -> dict:
    stem_dir = frames_root / clip.stem
    cache_file = stem_dir / ".cache.json"
    key = _cache_key(clip)

    if not force and cache_file.exists():
        try:
            if json.loads(cache_file.read_text()).get("key") == key:
                manifest = json.loads(cache_file.read_text()).get("clip_manifest")
                if manifest:
                    print(f"  · {clip.name}: cache hit ({len(manifest['frames'])} frames)")
                    return manifest
        except (json.JSONDecodeError, OSError):
            pass

    if stem_dir.exists():
        shutil.rmtree(stem_dir)
    stem_dir.mkdir(parents=True, exist_ok=True)

    frames = _run_pass(ffmpeg, clip, stem_dir, "i", f"fps={fps}")
    frames += _run_pass(ffmpeg, clip, stem_dir, "s", f"select='gt(scene,{scene})'")
    frames.sort(key=lambda f: (f["t_ms"] is None, f["t_ms"] or 0, f["file"]))

    clip_manifest = {
        "clip": clip.name,
        "rel_dir": str(stem_dir.relative_to(frames_root.parent.parent)),
        "frames": frames,
    }
    cache_file.write_text(json.dumps({"key": key, "clip_manifest": clip_manifest}, indent=2))
    print(f"  · {clip.name}: {len(frames)} frames")
    return clip_manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract reference frames for /view-video.")
    parser.add_argument("component", help="component name, e.g. toggle")
    parser.add_argument("--fps", type=float, default=4.0, help="fixed-interval sample rate (default 4)")
    parser.add_argument("--scene", type=float, default=0.3, help="scene-change threshold 0..1 (default 0.3)")
    parser.add_argument("--force", action="store_true", help="ignore cache and re-extract")
    args = parser.parse_args()

    video_dir = Path("refs/video") / args.component
    if not video_dir.is_dir():
        sys.exit(
            f"No clips dir at {video_dir}/ — create it and drop screen-recordings "
            f"(*.mov/*.mp4/*.m4v) inside, then re-run."
        )

    clips = _clips(video_dir)
    if not clips:
        sys.exit(f"No *.mov/*.mp4/*.m4v clips found in {video_dir}/")

    ffmpeg = _ffmpeg()
    frames_root = video_dir / ".frames"
    frames_root.mkdir(parents=True, exist_ok=True)

    print(f"[extract_frames] {args.component}: {len(clips)} clip(s) @ {args.fps}fps, scene>{args.scene}")
    clip_manifests = [_process_clip(ffmpeg, c, frames_root, args.fps, args.scene, args.force) for c in clips]

    manifest = {"component": args.component, "fps": args.fps, "scene": args.scene, "clips": clip_manifests}
    (frames_root / "manifest.json").write_text(json.dumps(manifest, indent=2))
    total = sum(len(c["frames"]) for c in clip_manifests)
    print(f"[extract_frames] wrote {total} frames + manifest.json under {frames_root}/")


if __name__ == "__main__":
    main()
