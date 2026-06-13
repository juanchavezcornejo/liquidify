---
description: Turn reference clips into frames + a behaviour brief via video-analyst
---

## `/view-video <name> [context]`

Plan-mode visual step. Optional free-text `context` is forwarded to the analyst.

### Preflight
- [ ] Clips present in `refs/video/<name>/` (any `*.mov` / `*.mp4` / `*.m4v`, named freely).

### Steps
1. Run `pnpm video:frames <name>` — ffmpeg interval + scene-change passes (cached) → frames + `manifest.json`.
2. Dispatch the **video-analyst** subagent over the extracted frames.

### Post-condition
`tmp/refs/<name>/behavior.md` exists: transition timeline (`t_ms`), durations/easing, per-state colours, motion notes, and a proposed StorySection list to confirm at `/plan-spec`.
