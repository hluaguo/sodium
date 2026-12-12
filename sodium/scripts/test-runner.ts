import { createHash, randomUUID } from "node:crypto"
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

export const checkCacheDir = fileURLToPath(new URL("../../node_modules/.cache/sodium-checks/", import.meta.url))

export const digest = (data: Buffer | string) => createHash("sha256").update(data).digest("hex")

export function saveJson(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + "." + randomUUID()
  writeFileSync(temp, JSON.stringify(value, null, 2) + "\n")
  renameSync(temp, path)
}

export function jobLimit(value = process.env.SODIUM_CHECK_JOBS) {
  if (!value) return Math.min(5, Math.max(1, Math.floor(availableParallelism() / 2)))
  const count = Number(value)
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("SODIUM_CHECK_JOBS must be a positive integer")
  return count
}

export function slowestFirst<T>(items: T[], name: (item: T) => string, durations: Record<string, number>) {
  const weight = (item: T) => {
    const value = durations[name(item)]
    return Number.isFinite(value) && value > 0 ? value : 0
  }
  return items.toSorted((a, b) => weight(b) - weight(a))
}

export function caseTimings(suite: "playgrounds" | "motion" | "parity" | "smoke") {
  const path = join(checkCacheDir, "timings", suite + ".json")
  let history: Record<string, number> = {}
  try {
    const data = JSON.parse(readFileSync(path, "utf8"))
    if (data && typeof data === "object" && !Array.isArray(data)) history = data
  } catch {}
  const cases: Record<string, number> = {}
  function save() {
    try {
      saveJson(path, { ...history, ...cases })
      const dir = process.env.SODIUM_TIMING_DIR
      if (dir) {
        const { userCPUTime, systemCPUTime, maxRSS } = process.resourceUsage()
        const driver = { cpuMs: Math.round((userCPUTime + systemCPUTime) / 1000), peakRssKiB: maxRSS }
        writeFileSync(join(dir, suite + ".json"), JSON.stringify({ driver, cases }))
      }
    } catch (error) {
      console.warn("Could not save case timings", error)
    }
  }
  return {
    async run<T>(items: T[], name: (item: T) => string, limit: number, check: (item: T) => Promise<void>) {
      const queue = slowestFirst(items, name, history).values()
      let failed = false
      try {
        const workers = await Promise.allSettled(
          Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
            for (const item of queue) {
              if (failed) return
              const start = performance.now()
              try {
                await check(item)
              } catch (error) {
                failed = true
                throw error
              }
              cases[name(item)] = Math.round(performance.now() - start)
            }
          }),
        )
        const rejected = workers.find((worker) => worker.status === "rejected")
        if (rejected) throw rejected.reason
      } finally {
        save()
      }
    },
  }
}
