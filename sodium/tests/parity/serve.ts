import { createReadStream, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join } from "node:path"
import { fileURLToPath } from "node:url"

export const parityUrl = `http://127.0.0.1:${process.env.SODIUM_PARITY_PORT ?? 4174}`

const dist = fileURLToPath(new URL("./dist", import.meta.url))
const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
}

if (import.meta.main)
  createServer((req, res) => {
    const path = join(dist, decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname))
    if (!path.startsWith(dist) || !existsSync(path) || !statSync(path).isFile()) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" })
    createReadStream(path).pipe(res)
  }).listen(Number(new URL(parityUrl).port), "127.0.0.1")
