# Banner audit · LQ-927

This archive records the 2026-11-25 Banner audit and its follow-up Accessibility,
Visuals and Localization checks. Start with [the expanded report](report-v2.md)
The [report bundle](reports.tar.gz) contains the original HTML, JSON, Markdown,
score and validation files for both runs. The initial `report.md` retains the
first audit result; `report-v2.md` supersedes it. Extract the bundle with
`tar -xzf reports.tar.gz` in a separate directory to view the original HTML/JSON.

The expanded result is **9.0/10 · Partial**. Accessibility is **7.0 · Partial**,
Visuals **7.0**, and Localization **10.0**. The report identifies WebKit action
label contrast as blocking, plus missing packed-subpath CSS and long action
labels overflowing their painted controls. The JSON retains criterion outcomes,
reproduction steps, target identities, evidence hashes and remaining manual checks.

The latest report is **draft**: concurrent edits in the original checkout broke
preservation equality with the audit-start snapshot. Results apply to the frozen
candidate below, not a later working tree or published release. The initial report's
`complete` status is its historical state before those concurrent edits. Partial
coverage and pending assistive-technology checks remain explicit in both reports.

## Audited candidate

- Repository HEAD at capture: `222aedb412c6ebeba549be82cdf6dad7149253e9`.
- Captured dirty-source SHA-256: `8d5547b93aa3879f602770893a9c9a96e6cd3a720de1bf02903d31709dd5c9cb`.
- Target: `banner-fresh-candidate-2026-11-25`.
- Matching tokens/motion/glass/react tarball set SHA-256: `9797b2c98d6355e848aa10b2f71306fcd928e439363964fcd92897101f55a41d`.

## Evidence location and validation

The report bundle contains byte-for-byte copies from the external run directory.
The two Markdown reports alongside it only have trailing blank lines trimmed:

`/Users/juan/Documents/ChatGPT/Liquidify/banner-audit-2026-11-25`

Evidence paths in the report JSON resolve against that original run directory,
**not this Git archive or the extracted report bundle**. The raw screenshots, command logs, candidate packages,
disposable source copies, probe scripts and consumer fixtures remain there. They
are not bundled here. This archive alone cannot rerun evidence validation or
reproduce the browser checks. `SHA256SUMS` verifies the Markdown reports and the report bundle;
it does not replace raw-evidence validation.

Both report JSON files were revalidated against the preserved evidence before
this archive was committed. From a machine retaining the run directory, use its
captured helper (including its adjacent references):

```sh
cd /Users/juan/Documents/ChatGPT/Liquidify/banner-audit-2026-11-25
python3 library/source/skills/liquidify-component-audit/scripts/audit.py validate report.json
python3 library/source/skills/liquidify-component-audit/scripts/audit.py validate report-v2.json
```

The expanded browser checks exercised Chromium, Playwright WebKit and Firefox.
Real Safari zoom/AX checks are supplemental; VoiceOver speech was not verified.
This commit archives audit results; it does not apply the proposed component fixes.
