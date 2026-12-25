import assert from "node:assert/strict"
import { execFile, spawnSync } from "node:child_process"
import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { createCanvas } from "@napi-rs/canvas"
import { compactCapture } from "../../src/capture/compact.ts"
import { videoFrames, writeVideo } from "../../src/cli-video.ts"
import { visualMotion } from "../../src/images/sheets.ts"
import { stateDelta } from "../../src/page/bridge.ts"
import { connect, picture, serve } from "../harness.ts"

const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url))
const run = promisify(execFile)
const idle = { action: { kind: "idle" }, duration_ms: 100, frames: 1 }
const page = { "index.html": "<button>One</button><button>Two</button>" }

test("a failed crop leaves no frames in latest or named storage, even without a filmstrip", async (t) => {
  const site = await serve(page)
  t.after(() => site.close())
  const { call, raw, close } = await connect()
  t.after(close)
  await call("sodium_open", { url: site.url })
  for (const args of [
    { region: "#missing", image: false },
    { region: "button" },
    { region: "target" },
    { region: "target", action: { kind: "click", target: "#missing" } },
  ]) {
    const result = await raw("sodium_capture", { ...idle, ...args, save_as: "blocked" })
    assert.ok(result.isError)
    assert.equal(result.report.cropBlocked, true)
    assert.ok(result.report.regionUnavailable)
    assert.equal(result.report.error, result.report.regionUnavailable)
    assert.deepEqual(result.images, [])
  }
  for (const capture of ["latest", "blocked"]) {
    const result = await raw("sodium_frame", { capture, source: "recording" })
    assert.ok(result.isError)
    assert.deepEqual(result.images, [])
  }
})

test("a missing CLI region blocks both files and a stale uncropped recording cannot reach ffmpeg", async (t) => {
  const site = await serve(page)
  t.after(() => site.close())
  const dir = await mkdtemp(join(tmpdir(), "sodium-crop-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const video = join(dir, "capture.mp4")
  await assert.rejects(
    run(process.execPath, [
      cli,
      "capture",
      site.url,
      "--duration=100",
      "--region=#missing",
      "--video",
      video,
      "--out",
      join(dir, "strip.jpg"),
    ]),
    (error: { code: number; stdout: string; stderr: string }) => {
      assert.equal(error.code, 1)
      assert.equal(error.stdout, "")
      const report = JSON.parse(error.stderr)
      assert.equal(report.cropBlocked, true)
      assert.match(report.regionUnavailable, /after the action/)
      return true
    },
  )
  await assert.rejects(
    writeVideo(video, { recording: [], frames: [], config: { region: "#missing", captureRegion: null }, report: {} }),
    { details: { cropBlocked: true } },
  )
  assert.deepEqual(await readdir(dir), [])
})

test("raw and compact visual motion share the earliest maximum and omit a missing peak", async () => {
  const canvas = createCanvas(4, 4)
  const ctx = canvas.getContext("2d")
  const recording = [0, 1, 4, 1].map((width, index) => {
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, 4, 4)
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, width, 4)
    return { ms: index * 20.125, data: canvas.encodeSync("png") }
  })
  const motion = await visualMotion(recording)
  const compact = compactCapture({ visualMotion: motion }).visualMotion
  assert.deepEqual(motion.peak, { frameIndex: 2, ms: 40.25, changedPixels: 12 })
  assert.deepEqual(compact.peak, motion.peak)
  assert.equal(compact.changedFrames, 3)
  assert.equal(compact.changes, undefined)
  assert.equal(motion.changes.length, 3)
  const still = await visualMotion([recording[0], recording[0]])
  assert.equal(still.peak, undefined)
  assert.equal(compactCapture({ visualMotion: still }).visualMotion.peak, undefined)
})

test("video ticks preserve source indices and report skipped observations even with identical JPEGs", () => {
  const data = Buffer.from("same")
  const plan = (times: number[]) =>
    videoFrames(
      times.map((ms) => ({ ms, data })),
      200,
    )
  const video = plan([0, 33, 80, 82, 199])
  assert.deepEqual(video.report.videoFrameIndices, [0, 0, 1, 1, 1, 3, 3, 3, 3, 3, 3, 3, 4])
  assert.deepEqual(video.report.omittedVideoFrames, [{ frameIndex: 2, ms: 80 }])
  assert.deepEqual([...video], Array(13).fill(data))
  assert.deepEqual(plan([0, 0, 0, 50]).report.omittedVideoFrames, [
    { frameIndex: 0, ms: 0 },
    { frameIndex: 1, ms: 0 },
  ])
  assert.deepEqual(plan([4]).report.omittedVideoFrames, [])
})

test("CLI video JSON accounts for every retained observation", async (t) => {
  const encoders = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" })
  if (!encoders.stdout?.includes(" libx264 ")) return t.skip("Requires ffmpeg with libx264")
  const site = await serve(page)
  t.after(() => site.close())
  const dir = await mkdtemp(join(tmpdir(), "sodium-coverage-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { stdout } = await run(process.execPath, [
    cli,
    "capture",
    site.url,
    "--duration=100",
    "--video",
    join(dir, "video.mp4"),
  ])
  const { recordedFrames, videoFrameIndices, omittedVideoFrames } = JSON.parse(stdout)
  const used = new Set(videoFrameIndices)
  assert.ok(used.size > 0)
  assert.deepEqual(
    omittedVideoFrames.map((frame: { frameIndex: number }) => frame.frameIndex),
    Array.from({ length: recordedFrames }, (_, index) => index).filter((index) => !used.has(index)),
  )
})

test("image=false skips the JPEG response while retaining the recording and accessibility timeline", async (t) => {
  const site = await serve(page)
  t.after(() => site.close())
  const { call, close } = await connect()
  t.after(close)
  await call("sodium_open", { url: site.url })
  const [plain, images] = await call("sodium_capture", idle)
  assert.equal(plain.stateDiff, "unavailable")
  assert.equal(images.length, 1)
  const [report, attachments] = await call("sodium_capture", {
    ...idle,
    image: false,
    compact: false,
    accessibility: true,
    region: "button:first-child",
    padding: 0,
    save_as: "quiet",
  })
  assert.deepEqual(attachments, [])
  assert.equal(report.stateDiff, "unavailable")
  assert.ok(report.accessibilityTimeline.samplesTaken >= 2)
  assert.ok(report.recordedFrameTimesMs.length)
  const [, frames] = await call("sodium_frame", { capture: "quiet", source: "recording" })
  assert.equal((await picture(frames)).width, report.captureRegion.width)
})

test("only two comparable bridge snapshots can report unchanged state", () => {
  const missing = { url: "/", components: null }
  const present = { url: "/", components: [{ ref: "c1" }] }
  assert.equal(stateDelta(missing, present), "unavailable")
  assert.equal(stateDelta(present, missing), "unavailable")
  assert.equal(stateDelta(present, present), null)
})

test("registry stdio starts and lists components with browser and image imports blocked", async (t) => {
  const hook = `
    import { registerHooks } from "node:module"
    registerHooks({
      resolve(name, context, next) {
        if (name === "playwright-core" || name === "@napi-rs/canvas") throw Error(name)
        const result = next(name, context)
        if (/\\/tools\\/(capture|page|state)\\.[jt]s$/.test(result.url)) throw Error(result.url)
        return result
      }
    })
  `
  const { client, close } = await connect(
    { NODE_OPTIONS: "--import=data:text/javascript;base64," + Buffer.from(hook).toString("base64") },
    ["serve", "--tools=registry"],
  )
  t.after(close)
  assert.deepEqual(
    (await client.listTools()).tools.map((tool) => tool.name),
    ["sodium_components"],
  )
})
