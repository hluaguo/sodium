import { createHash, randomUUID } from "node:crypto"
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { gunzipSync, gzipSync } from "node:zlib"

const hash = (value: string) => createHash("sha256").update(value).digest("hex")

/** Keep one compressed result per source in Vite's local cache. */
export function cachedHighlighter<Lang extends string>(
  directory: string,
  rendererVersion: string,
  render: (code: string, lang: Lang) => Promise<string>,
) {
  const ready = mkdir(directory, { recursive: true }).then(
    () => true,
    () => false,
  )
  const pending = new Map<string, Promise<string>>()

  async function load(slot: string, key: string, code: string, lang: Lang) {
    if (!(await ready)) return render(code, lang)
    const file = join(directory, hash(slot) + ".gz")
    try {
      const cached = gunzipSync(await readFile(file)).toString("utf8")
      if (cached.startsWith(key + "\n")) return cached.slice(key.length + 1)
    } catch {
      // A missing or damaged entry is rebuilt from source.
    }
    const html = await render(code, lang)
    const temporary = file + "." + randomUUID() + ".tmp"
    try {
      await writeFile(temporary, gzipSync(key + "\n" + html, { level: 1 }))
      await rename(temporary, file)
    } catch {
      // A read-only or full cache must still produce a normal build.
      await rm(temporary, { force: true }).catch(() => {})
    }
    return html
  }

  return (code: string, lang: Lang, slot: string) => {
    const key = hash(rendererVersion + "\0" + lang + "\0" + code)
    const job = pending.get(key)
    if (job) return job
    const result = load(slot, key, code, lang).finally(() => pending.delete(key))
    pending.set(key, result)
    return result
  }
}
