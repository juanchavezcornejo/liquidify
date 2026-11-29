"""Schema 3 verified-only scores, review prerequisites and concise presentation."""
from html import escape

ASPECTS = (
    ("api", "API", ("api",)), ("behavior", "Behavior", ("behavior",)),
    ("accessibility", "Accessibility", ("accessibility",)),
    ("localization", "Localization", ("localization",)),
    ("code", "Code quality", ("react",)), ("conventions", "Conventions", ("conventions",)),
    ("ssr", "SSR", ("ssr",)), ("visual", "Visuals", ("visual",)),
    ("performance", "Performance", ("performance",)),
    ("documentation", "Documentation", ("documentation",)),
    ("apple", "Apple fidelity", ("swiftui", "apple")),
)
MODES = ("normal", "os-increased", "app-increased", "forced-colors")
SEVERITIES = {name: i for i, name in enumerate(("critical", "high", "medium", "low", "info"))}


def color_band(value):
    if value is None:
        return "unverified"
    return "red" if value < 4 else "amber" if value < 7 else "teal" if value < 9 else "green"


def aspect_scores(report):
    from report import criterion_state, missing_requirements
    rows = []
    for id, label, prefixes in ASPECTS:
        criteria = [c for c in report["criteria"] if c["id"].split(".")[0] in prefixes]
        states = [criterion_state(c, report) if c["reviewed"] else "not tested" for c in criteria]
        passed, failed = states.count("pass"), states.count("fail")
        # A failed criterion is verified but may still contain unresolved scenarios.
        partial = any(not c["reviewed"] or (c["applicable"] and (
            criterion_state(c, report) == "not tested" or missing_requirements(c, report)
            or any(o["state"] == "not tested" for o in c["observations"])
            or any(not q["applicability"]["reviewed"] for q in c["requirements"]))) for c in criteria)
        value = 1 + 9 * passed / (passed + failed) if passed + failed else None
        rows.append({"id": id, "label": label, "value": value, "partial": partial,
                     "status": "Not verified" if value is None else "Partial" if partial else "Verified",
                     "color": color_band(value), "passed": passed, "failed": failed,
                     "unverified": states.count("not tested"), "notApplicable": states.count("not applicable")})
    rows.sort(key=lambda row: (row["value"] is None, row["value"] or 0, row["label"]))
    scored = [r["value"] for r in rows if r["value"] is not None]
    value = sum(scored) / len(scored) if scored else None
    partial = any(row["partial"] for row in rows)
    global_score = {"value": value, "partial": partial, "status": "Not verified" if value is None else "Partial" if partial else "Verified", "color": color_band(value)}
    return {"version": "1.0.0", "global": global_score, "aspects": rows}


def review_errors(report):
    """Validate target-bound mode review for each failed accessibility scenario.

    Receipts and hashes still require semantic review: structure alone cannot
    establish that a mode was genuinely exercised or a control was reachable.
    """
    errors = []
    evidence = {e["id"]: e for e in report["evidence"]}
    requirements = {(c["id"], q["id"], q["environmentId"]) for c in report["criteria"] for q in c["requirements"]}
    def bound(ids):
        return bool(ids) and all(e in evidence and evidence[e]["targetId"] == report["target"]["id"]
                                and evidence[e]["targetSha256"] == report["target"]["sha256"] for e in ids)
    reviews = {}
    for item in report["accessibilityReviews"]:
        binding = (item["criterionId"], item["requirementId"], item["environmentId"])
        key = (*binding, item["mode"], item["theme"])
        if key in reviews:
            errors.append("Duplicate accessibility mode review: " + "/".join(key))
        reviews[key] = item
        if binding not in requirements or not item["criterionId"].startswith("accessibility.") and item["criterionId"] != "apple.accessibility":
            errors.append("Accessibility review needs an exact accessibility requirement binding")
        if item["status"] in ("tested", "unsupported") and not bound(item["evidenceIds"]):
            errors.append("Accessibility mode review needs target-bound evidence")
        if item["mode"] == "normal" and item["status"] == "unsupported":
            errors.append("Normal presentation cannot be unsupported")
    for c in report["criteria"]:
        if c["id"].startswith("accessibility.") or c["id"] == "apple.accessibility":
            for o in c["observations"]:
                if o["state"] != "fail":
                    continue
                for mode in MODES:
                    for theme in ("light", "dark"):
                        item = reviews.get((c["id"], o["id"], o["environmentId"], mode, theme))
                        if not item or item["status"] == "unavailable":
                            errors.append(f"Accessibility failure requires high-contrast review: {c['id']}/{o['id']}/{mode}/{theme}; retain as unresolved")
    for f in report["findings"]:
        if f["kind"] != "confirmed defect" or not any(c.startswith("accessibility.") or c == "apple.accessibility" for c in f["criterionIds"]):
            continue
        for cid in f["criterionIds"]:
            if cid.startswith("accessibility.") or cid == "apple.accessibility":
                if not any(o["state"] == "fail" for c in report["criteria"] if c["id"] == cid for o in c["observations"]):
                    errors.append("Accessibility finding needs its own failed scenario and high-contrast review: " + cid)
        alternate = f.get("alternatePresentation")
        if not alternate or alternate["assessment"] == "unresolved" or not bound(alternate["evidenceIds"]):
            errors.append("Accessibility finding requires evidenced alternate-presentation assessment")
        elif "accessibility.contrast" in f["criterionIds"] and alternate["assessment"] in ("not-relevant", "conforming-reachable"):
            errors.append("Default-palette contrast defect cannot be confirmed when a conforming alternate presentation is reachable; record remaining failures separately")
    mappings = {}
    for item in report["conventionMappings"]:
        mappings.setdefault(item["criterionId"], []).append(item)
        if item["criterionId"] not in {c["id"] for c in report["criteria"] if c["id"].startswith("conventions.")} or not bound([item["evidenceId"]]):
            errors.append("Convention mapping requires a convention criterion and target-bound captured rule")
    for c in report["criteria"]:
        if c["id"].startswith("conventions.") and any(o["state"] in ("pass", "fail") for o in c["observations"]) and c["id"] not in mappings:
            errors.append("Verified conventions need a captured project rule: " + c["id"])
    return errors


def findings(report):
    selected = [f for f in report["findings"] if f["kind"] in ("confirmed defect", "recommendation")]
    return sorted(selected, key=lambda f: (f["kind"] != "confirmed defect", SEVERITIES[f["severity"]], f["title"], f["id"]))


def finding_aspects(finding):
    prefixes = {c.split(".")[0] for c in finding["criterionIds"]}
    return [label for _, label, keys in ASPECTS if prefixes.intersection(keys)]


def render_markdown(report):
    result = aspect_scores(report)
    def value(row):
        return "Not verified" if row["value"] is None else f"{row['value']:.1f}/10" + (" · Partial" if row["partial"] else "")
    lines = [f"# {report['component']} component audit", "", f"Global: **{value(result['global'])}**", "",
             "| Aspect | Score |", "| --- | --- |"]
    lines += [f"| {r['label']} | {value(r)} |" for r in result["aspects"]]
    lines += ["", "Scores reflect verified checks only; Partial means applicable checks remain unverified.", "", "## Findings", ""]
    for f in findings(report):
        lines += [f"### {f['title']}", "", f"{', '.join(finding_aspects(f))} · {f['severity']} · {f['kind']}" + (" · Blocking" if f["blocking"] else ""), "",
                  f"Impact: {f['observed']}", "", f"Proposed fix: {f['expected']}", ""]
    if not findings(report):
        lines += ["No confirmed issues or recommendations in the verified checks."]
    return "\n".join(lines) + "\n"


def render_html(report):
    if report["schemaVersion"] < 3:
        from report import render
        return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Historical audit</title><body><h1>Historical audit — original scoring preserved</h1><pre style="white-space:pre-wrap">' + escape(render(report)) + '</pre></body></html>'
    result = aspect_scores(report)
    def bar(label, row, global_bar=False):
        value = row["value"]
        number = "Not verified" if value is None else f"{value:.1f}/10"
        status = ' <span class="partial">Partial</span>' if value is not None and row["partial"] else ''
        band = color_band(value)
        meter = '<div class="track unverified" aria-hidden="true"></div>' if value is None else f'<div class="meter {band}" role="meter" aria-valuemin="1" aria-valuemax="10" aria-valuenow="{value:.8f}" aria-label="{escape(label, quote=True)}: {number}{"; partial verification" if row["partial"] else ""}"><span style="width:{value * 10:.8f}%"></span></div>'
        return f'<div class="rating {"global" if global_bar else ""}"><div class="rating-label"><span>{escape(label)}{status}</span><strong>{number}</strong></div>{meter}</div>'
    body = [f'<header><p class="eyebrow">LIQUIDIFY · COMPONENT AUDIT</p><h1>{escape(report["component"])}</h1></header>', '<section aria-label="Scores">', bar("Global", result['global'], True), '<div class="aspects">']
    body += [bar(row['label'], row) for row in result['aspects']]
    body += ['</div><p class="legend"><span class="red">1–3.9 · Low</span><span class="amber">4–6.9 · Needs work</span><span class="teal">7–8.9 · Good</span><span class="green">9–10 · Strong</span><span>Gray · Not verified</span></p><p class="note">Scores reflect verified checks only. Partial means applicable checks remain unverified.</p></section>', '<section aria-labelledby="findings"><h2 id="findings">Findings and proposed fixes</h2>']
    for f in findings(report):
        body += ['<article>', f'<p class="meta">{escape(" · ".join(finding_aspects(f)))} · {escape(f["severity"])} · {escape(f["kind"])}' + (' <strong class="blocking">Blocking</strong>' if f['blocking'] else '') + '</p>', f'<h3>{escape(f["title"])}</h3>', f'<p><strong>Impact:</strong> {escape(f["observed"])}</p>', f'<p><strong>Proposed fix:</strong> {escape(f["expected"])}</p>', '</article>']
    if not findings(report):
        body += ['<p>No confirmed issues or recommendations in the verified checks.</p>']
    body += ['</section>']
    return '''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>''' + escape(report['component']) + ''' audit</title><style>
:root{font:16px/1.55 system-ui,sans-serif;color:#17212b;background:#f5f7fa;--red:#a82935;--amber:#875600;--teal:#096b75;--green:#21733c}
*{box-sizing:border-box}body{max-width:1000px;margin:40px auto;padding:0 24px 48px}h1{overflow-wrap:anywhere;font-size:clamp(2rem,5vw,3.5rem);margin:0 0 24px;letter-spacing:-.04em}h2{margin-top:32px}h3{margin:8px 0;font-size:1.15rem}.eyebrow,.meta,.note{color:#526174}.eyebrow{font-size:.78rem;letter-spacing:.08em}section{margin-bottom:24px}.aspects{display:grid;grid-template-columns:1fr 1fr;gap:18px 28px}.rating{min-width:0}.rating-label{display:flex;gap:12px;align-items:baseline;justify-content:space-between;margin-bottom:6px}.global{background:white;border:1px solid #d6dee6;border-radius:12px;padding:20px;margin-bottom:24px;font-size:1.2rem}.partial{display:inline-block;font-size:.72rem;font-weight:500;color:#526174;border:1px solid #bcc7d1;border-radius:4px;padding:0 5px;margin-left:7px}.meter,.track{width:100%;height:12px;display:block;border:0;border-radius:8px;background:#dfe5eb}.meter{--bar:var(--teal);overflow:hidden}.meter span{height:100%;display:block;border-radius:8px;background:var(--bar)}.red{color:var(--red);--bar:var(--red)}.amber{color:var(--amber);--bar:var(--amber)}.teal{color:var(--teal);--bar:var(--teal)}.green{color:var(--green);--bar:var(--green)}.legend{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:.78rem;margin-top:24px}.note{font-size:.8rem}article{background:#fff;border:1px solid #d6dee6;border-radius:12px;padding:20px;margin:14px 0;overflow-wrap:anywhere}.meta{font-size:.8rem;margin:0}.blocking{color:#a82935;border:1px solid currentColor;border-radius:4px;padding:1px 6px;margin-left:6px}article p:last-child{margin-bottom:0}@media(max-width:600px){body{padding:0 16px 24px;margin-top:24px}.aspects{grid-template-columns:1fr}.rating-label{font-size:.92rem}.global{padding:16px}article{padding:16px}}
</style></head><body>''' + '<main>' + ''.join(body) + '</main></body></html>\n'
