// Local-only Turbo HTTP cache experiment. No service credentials or shared cache writes.
import { createServer } from "node:http"
import { promisify } from "node:util"
import { execFile } from "node:child_process"
import { randomUUID } from "node:crypto"
import assert from "node:assert/strict"
const artifacts = new Map()
const token = randomUUID()
const server = createServer(async (req, res) => {
  if (req.headers.authorization !== "Bearer " + token) {
    res.writeHead(403).end()
    return
  }
  const path = req.url.split("?")[0]
  if (!path.startsWith("/v8/artifacts/")) {
    res.writeHead(404).end()
    return
  }
  if (req.method === "PUT") {
    const body = []
    for await (const chunk of req) body.push(chunk)
    artifacts.set(path, Buffer.concat(body))
    res.writeHead(200).end("{}")
  } else if (artifacts.has(path)) {
    res
      .writeHead(200, { "x-artifact-duration": "0", "content-type": "application/octet-stream" })
      .end(artifacts.get(path))
  } else res.writeHead(404).end()
})
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
try {
  const args = [
    "exec",
    "turbo",
    "run",
    "build",
    "--filter=@liquidify/tokens",
    "--cache=remote:rw",
    "--api=http://127.0.0.1:" + server.address().port,
    "--team=local-benchmark",
  ]
  const env = { ...process.env, TURBO_TOKEN: token, TURBO_TELEMETRY_DISABLED: "1" }
  for (const phase of ["cold", "warm", "environment change"]) {
    if (phase === "environment change") env.LIQUIDIFY_DOC_SOURCE_CACHE = "benchmark-only"
    const start = performance.now()
    const { stdout } = await promisify(execFile)("pnpm", args, { env, maxBuffer: 1e7 })
    assert.match(stdout, phase === "warm" ? /cache hit/ : /cache miss/)
    console.log(phase, Math.round(performance.now() - start) + "ms", artifacts.size + " artifacts")
  }
  assert.equal(artifacts.size, 2)
} finally {
  server.close()
}
