import { spawn, type ChildProcess } from "node:child_process"
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { jobLimit, saveJson } from "../sodium/scripts/test-runner.ts"

export type Check = { name: string; command: string; cwd?: string; args?: string[]; passed?: () => void }
export type CheckJob = {
  id: string
  needs: string[]
  prepare: () => Check | undefined
}

export async function schedule<T extends { id: string; needs: string[] }>(
  jobs: T[],
  limit: number,
  run: (job: T) => Promise<void>,
  abort: () => void,
) {
  const pending = [...jobs]
  const active = new Map<string, Promise<void>>()
  const done = new Set<string>()
  try {
    while (pending.length || active.size) {
      while (active.size < limit) {
        const next = pending.findIndex((job) => job.needs.every((id) => done.has(id)))
        if (next < 0) break
        const [job] = pending.splice(next, 1)
        active.set(
          job.id,
          run(job).then(() => {
            done.add(job.id)
            active.delete(job.id)
          }),
        )
      }
      if (!active.size) throw new Error("Unresolved check dependencies: " + pending.map((job) => job.id).join(", "))
      await Promise.race(active.values())
    }
  } catch (error) {
    abort()
    await Promise.allSettled(active.values())
    throw error
  }
}

type Result = {
  id: string
  startMs: number
  durationMs: number
  status: "passed" | "cached" | "failed" | "cancelled"
}

export type CacheStats = Record<string, { hits: number; total: number }>

function report(dir: string, start: number, jobs: Result[], cache: CacheStats) {
  const suites: Record<string, { cases: Record<string, number>; driver: { cpuMs: number; peakRssKiB: number } }> = {}
  const slowest: { suite: string; name: string; ms: number }[] = []
  for (const { id } of jobs) {
    const file = join(dir, id + ".json")
    if (!existsSync(file)) continue
    suites[id] = JSON.parse(readFileSync(file, "utf8"))
    for (const [name, ms] of Object.entries(suites[id].cases)) slowest.push({ suite: id, name, ms })
  }
  const top = slowest.sort((a, b) => b.ms - a.ms).slice(0, 10)
  const path = "tests/results/checks.json"
  saveJson(path, { durationMs: Math.round(performance.now() - start), jobs, cache, slowest: top, suites })
  console.log(`Timing report: ${path}`)
}

export async function runJobs(jobs: CheckJob[], cache?: CacheStats) {
  const start = performance.now()
  const limit = jobLimit()
  const dir = mkdtempSync(join(tmpdir(), "sodium-check-"))
  const results: Result[] = []
  const running = new Set<ChildProcess>()
  let cancelled = false
  const terminate = () => {
    cancelled = true
    for (const child of running) {
      if (!child.pid) continue
      try {
        process.kill(-child.pid, "SIGTERM")
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error
      }
    }
  }
  process.once("SIGINT", terminate)
  process.once("SIGTERM", terminate)
  const run = async ({ id, prepare }: CheckJob) => {
    if (cancelled) throw new Error("Checks interrupted")
    const started = performance.now()
    const result: Result = { id, startMs: Math.round(started - start), durationMs: 0, status: "failed" }
    results.push(result)
    try {
      const task = prepare()
      if (!task) {
        result.status = "cached"
        return
      }
      const { name, command, cwd, args = [] } = task
      const log = join(dir, id + ".log")
      const fd = openSync(log, "w")
      console.log(`→ ${name}`)
      const child = spawn("sh", ["-c", command, "sodium-check", ...args], {
        cwd,
        detached: true,
        env: { ...process.env, SODIUM_TIMING_DIR: dir },
        stdio: ["ignore", fd, fd],
      })
      closeSync(fd)
      running.add(child)
      const exit = await new Promise<number | string | null>((resolve, reject) => {
        child.once("error", reject)
        child.once("close", (code, signal) => resolve(signal ?? code))
      }).finally(() => running.delete(child))
      const elapsed = ((performance.now() - started) / 1000).toFixed(1) + "s"
      if (cancelled) {
        result.status = "cancelled"
        console.log(`– ${name} cancelled (${elapsed})`)
        throw new Error("Checks interrupted")
      }
      if (exit !== 0) {
        console.error(`✗ ${name} (${elapsed}; ${exit})`)
        console.error(readFileSync(log, "utf8").split("\n").slice(-40).join("\n"))
        throw new Error(`${name} failed`)
      }
      task.passed?.()
      result.status = "passed"
      console.log(`✓ ${name} (${elapsed})`)
    } finally {
      result.durationMs = Math.round(performance.now() - started)
    }
  }
  let success = false
  try {
    await schedule(jobs, limit, run, terminate)
    if (cancelled) throw new Error("Checks interrupted")
    success = true
  } finally {
    process.removeListener("SIGINT", terminate)
    process.removeListener("SIGTERM", terminate)
    if (cache) {
      try {
        report(dir, start, results, cache)
      } catch (error) {
        console.warn("Could not write timing report", error)
      }
    }
    if (success) rmSync(dir, { recursive: true, force: true })
    else console.error(`Full check logs: ${dir}`)
  }
}
