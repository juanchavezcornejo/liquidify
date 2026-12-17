import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { bump, git, intent, plan, validationBase } from "./impact.mjs"

const notes = (tier) => '---\n"@liquidify/page": ' + tier + "\n---\nUpdate behavior"
test("release intent", () => {
  const packages = { "@liquidify/page": "package.json" }
  assert.equal(intent(["---\n---\nEditorial only"], packages).tier, "none")
  assert.equal(intent(["patch", "major", "minor"].map(notes), packages).tier, "major")
  for (const invalid of [[], ["---\n---"], [notes("release")], [notes("minor").replace("page", "unknown")], ["broken"]])
    assert.throws(() => intent(invalid, packages))
  assert.equal(bump("0.2.4", "major"), "1.0.0")
  assert.equal(bump("0.2.4", "patch"), "0.2.5")
})
for (const site of [true, false])
  test("event policy and version preparation " + (site ? "site" : "library"), () => {
    const original = process.cwd()
    const dir = mkdtempSync(join(tmpdir(), "ci-impact-"))
    process.chdir(dir)
    try {
      git("init", "-q", "-b", "main")
      const commit = () => {
        git("add", "-A")
        git(
          "-c",
          "core.hooksPath=/dev/null",
          "-c",
          "user.name=Test",
          "-c",
          "user.email=t@example.invalid",
          "commit",
          "--no-gpg-sign",
          "-qm",
          "test",
        )
        return git("rev-parse", "HEAD").trim()
      }
      const pkg = site ? "package.json" : "packages/@liquidify/react/package.json"
      const src = site ? "app" : "packages/@liquidify/react/src"
      mkdirSync(src, { recursive: true })
      if (!site) writeFileSync("package.json", "{}")
      writeFileSync(
        pkg,
        JSON.stringify({ name: site ? "@liquidify/page" : "@liquidify/react", version: "0.0.0" }, null, 2),
      )
      const base = commit()
      const env = { LQ993_SCOPED: "true" }
      const pr = (head, draft = false) => ({
        pull_request: { head: { sha: head }, base: { sha: base }, draft },
      })
      writeFileSync(src + "/code.ts", "")
      const missing = commit()
      assert.ok(plan(pr(missing), env).warning)
      mkdirSync(".changeset")
      const file = ".changeset/example.md"
      writeFileSync(file, "---\n---\nEditorial")
      assert.ok(plan(pr(commit()), env).warning)
      for (const tier of ["major", "patch", "minor"]) {
        writeFileSync(file, notes(tier).replace("page", site ? "page" : "react"))
        const event = pr(commit())
        assert.equal(plan(event, env).full, tier === "major")
        assert.equal(plan(event, env).tier, tier)
        assert.equal(plan(event, {}).full, true)
        assert.equal(plan(pr(event.pull_request.head.sha, true), env).draft, true)
      }
      const before = git("rev-parse", "HEAD").trim()
      // A manual run on a multi-commit branch must catch earlier changes too.
      const dispatch = { repository: { default_branch: "main" } }
      const manual = { GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_SHA: before }
      git("update-ref", "refs/remotes/origin/main", base)
      assert.notEqual(git("rev-parse", "HEAD~1").trim(), base)
      assert.equal(validationBase(dispatch, manual), base)
      assert.equal(validationBase(pr(before), {}), base)
      assert.equal(validationBase({ before: missing }, { GITHUB_EVENT_NAME: "push" }), missing)
      git("update-ref", "refs/remotes/origin/main", before)
      assert.equal(validationBase(dispatch, manual), git("rev-parse", "HEAD~1").trim())
      const push = (head) => plan({ before: base }, { ...env, GITHUB_EVENT_NAME: "push", GITHUB_SHA: head })
      const merge = (tree) =>
        git(
          "-c",
          "user.name=Test",
          "-c",
          "user.email=t@example.invalid",
          "commit-tree",
          tree + "^{tree}",
          "-p",
          base,
          "-p",
          before,
          "-m",
          "Merge",
        ).trim()
      assert.equal(push(merge(before)).full, false)
      assert.equal(push(merge(missing)).full, true)
      const prepare = fileURLToPath(new URL("./prepare-version.mjs", import.meta.url))
      execFileSync(process.execPath, [prepare])
      assert.equal(git("status", "--porcelain"), "")
      execFileSync(process.execPath, [prepare, "--apply"])
      assert.equal(JSON.parse(readFileSync(pkg)).version, "0.1.0")
      const release = pr(commit())
      release.pull_request.base.sha = before
      assert.equal(plan(release, env).reason, "Version preparation")
      assert.equal(plan(release, env).full, true)
      writeFileSync(pkg, readFileSync(pkg, "utf8").replace("0.1.0", "0.2.0"))
      release.pull_request.head.sha = commit()
      assert.match(plan(release, env).warning, /manifest/)
      assert.ok(plan({}, env).full)
      assert.ok(plan({ before: base }, { ...env, GITHUB_EVENT_NAME: "push", GITHUB_SHA: before }).full)
    } finally {
      process.chdir(original)
      rmSync(dir, { recursive: true, force: true })
    }
  })
