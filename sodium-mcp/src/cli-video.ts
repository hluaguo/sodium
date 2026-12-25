import { spawn } from "node:child_process"
import { once } from "node:events"
import { link, mkdtemp, rm } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { pipeline } from "node:stream/promises"
import type { CaptureRecord, Frame } from "./capture/store.ts"
import { errorMessage, ToolError } from "./util/errors.ts"

const FPS = 60

export function videoFrames(frames: Frame[], endMs: number) {
  const last = frames.at(-1)
  if (!last) throw new ToolError("The recording retained no frames.")
  const lastTick = Math.ceil((last.ms * FPS) / 1000)
  const count = Math.max(Math.ceil((endMs * FPS) / 1000), lastTick + 1)
  if (!Number.isFinite(count) || count < 1 || count > 60 * FPS) throw new ToolError("Invalid capture timestamps.")
  let index = 0
  const videoFrameIndices: number[] = []
  for (let tick = 0; tick < count; tick++) {
    while (index + 1 < frames.length && frames[index + 1].ms <= (tick * 1000) / FPS) index++
    videoFrameIndices.push(index)
  }
  const used = new Set(videoFrameIndices)
  const omittedVideoFrames = frames.flatMap(({ ms }, frameIndex) => (used.has(frameIndex) ? [] : [{ frameIndex, ms }]))
  return {
    report: { videoFrameIndices, omittedVideoFrames },
    *[Symbol.iterator]() {
      for (const frameIndex of videoFrameIndices) yield frames[frameIndex].data
    },
  }
}

export async function writeVideo(file: string, { recording, report, config }: CaptureRecord) {
  if (report.cropBlocked || report.regionUnavailable || (config.region != null && !config.captureRegion))
    throw new ToolError(report.regionUnavailable ?? "Capture region unavailable.", { cropBlocked: true })
  const frames = videoFrames(recording, report.captureEndedMs ?? config.durationMs)
  const dir = await mkdtemp(join(dirname(resolve(file)), ".sodium-video-"))
  const temp = join(dir, "capture.mp4")
  try {
    const encoder = spawn(
      "ffmpeg",
      [
        "-nostdin",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(FPS),
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-vf",
        "pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_range=tv",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "16",
        "-movflags",
        "+faststart",
        temp,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    )
    let details = ""
    encoder.stderr.setEncoding("utf8").on("data", (chunk) => {
      details = (details + chunk).slice(-1024)
    })
    const [exit, input] = await Promise.allSettled([once(encoder, "close"), pipeline(frames, encoder.stdin)])
    if (exit.status === "rejected")
      throw new ToolError(`Could not start ffmpeg. Install ffmpeg with libx264 on PATH. ${errorMessage(exit.reason)}`)
    if (exit.value[0] !== 0) throw new ToolError(`ffmpeg failed: ${details.trim() || exit.value.join(" ")}`)
    if (input.status === "rejected") throw input.reason
    await link(temp, file)
    return frames.report
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
