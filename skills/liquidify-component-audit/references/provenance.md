# Provenance and reuse

This skill's prose, catalog and Python helpers are project-authored. No third-party executable implementation is vendored. The following researched projects informed the design; if future changes copy their code or substantial text, preserve the applicable license and notices and recheck the exact file's license at its pinned revision.

| Source | Pinned research revision | License observed | Adapted idea |
| --- | --- | --- | --- |
| https://github.com/anthropics/skills/tree/main/skills/skill-creator | e4bb5d960d87126ff3b3a8af1a104b7db67560ba | Apache-2.0, per-skill license | Fresh runs, evidence grading, baseline comparison, variance and official review viewer |
| https://github.com/vercel-labs/agent-skills | 5a37a6329fbad3666c3207392a6a7c0110e92efb | MIT declaration | Focused React/composition/performance references, filtered through primary React guidance |
| https://github.com/obra/superpowers | Revision must be pinned before copying | MIT | Claims require current verification |
| https://github.com/currents-dev/playwright-best-practices-skill | 0b75b5835a87de1fdd202ba965f3bc5a27738fdf | MIT | Focused fixtures, assertions and keyboard/focus testing |
| https://github.com/wshobson/agents | 51b9ae3ac68d9c236549a9b57f5dca7e6c0c168c | MIT | Manual accessibility procedure structure |

The upstream repositories are research pointers, not runtime dependencies; verify revisions before reuse. Rule suppression examples and blanket deprecation claims were not adopted. Unlicensed React-effect snippets were not copied. Paid ClawHub axe adapters are not part of the default execution path.

The skill-creator evaluator/viewer is used from an available installation, not copied into this skill. Its grading interchange fields are `text`, `passed`, and `evidence`. If unavailable, preserve JSON/Markdown results and report viewer generation as unavailable.

Apple source provenance lives in `apple-sources.json`, including recovery digest, declared scope, original references and stored/retrieved hashes. The source index is not permission to reproduce Apple documentation in full.
